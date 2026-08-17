import { pack } from './packs/dm26ex3.js';

const BACKUP_VERSION = 2;
const LEGACY_STORAGE_KEY = `duema4con:${pack.id}:v1`;
const ACTIVE_CATEGORY_KEY = `duema4con:${pack.id}:active-category:v2`;
const categoryMap = new Map(pack.categories.map(category => [category.id, category]));

const els = {
  eyebrow: document.querySelector('#eyebrow'),
  cardList: document.querySelector('#cardList'),
  missingList: document.querySelector('#missingList'),
  completionText: document.querySelector('#completionText'),
  completionLabel: document.querySelector('#completionLabel'),
  ownedSummary: document.querySelector('#ownedSummary'),
  missingSummary: document.querySelector('#missingSummary'),
  progressBar: document.querySelector('#progressBar'),
  missingBadge: document.querySelector('#missingBadge'),
  missingListSummary: document.querySelector('#missingListSummary'),
  checkView: document.querySelector('#checkView'),
  missingView: document.querySelector('#missingView'),
  navButtons: [...document.querySelectorAll('.nav-button')],
  filterButtons: [...document.querySelectorAll('[data-missing-filter]')],
  missingSegments: document.querySelector('#missingSegments'),
  incompleteFilterButton: document.querySelector('[data-missing-filter="incomplete"]'),
  zeroFilterButton: document.querySelector('[data-missing-filter="zero"]'),
  helperText: document.querySelector('#helperText'),
  checkIncompleteButton: document.querySelector('#checkIncompleteButton'),
  moreButton: document.querySelector('#moreButton'),
  dataMenu: document.querySelector('#dataMenu'),
  categoryButtons: [...document.querySelectorAll('[data-category]')],
  exportButton: document.querySelector('#exportButton'),
  importInput: document.querySelector('#importInput'),
  imageDialog: document.querySelector('#imageDialog'),
  imageDialogImg: document.querySelector('#imageDialogImg'),
  imageDialogNo: document.querySelector('#imageDialogNo'),
  imageDialogTitle: document.querySelector('#imageDialogTitle'),
  imageDialogClose: document.querySelector('#imageDialogClose'),
  toast: document.querySelector('#toast'),
};

let activeCategoryId = loadActiveCategoryId();
let countsByCategory = Object.fromEntries(pack.categories.map(category => [category.id, loadCounts(category)]));
let missingFilter = 'incomplete';
let toastTimer = 0;

function storageKey(categoryId) {
  return `duema4con:${pack.id}:${categoryId}:v2`;
}

function loadActiveCategoryId() {
  const stored = localStorage.getItem(ACTIVE_CATEGORY_KEY);
  return categoryMap.has(stored) ? stored : pack.defaultCategoryId;
}

function getCategory() {
  return categoryMap.get(activeCategoryId) || pack.categories[0];
}

function getCounts() {
  return countsByCategory[activeCategoryId];
}

function clampCount(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.trunc(n));
}

function emptyCounts(category) {
  return Object.fromEntries(category.cards.map(card => [card.id, 0]));
}

function normalizeCounts(category, raw, legacyNumberKeys = false) {
  return Object.fromEntries(category.cards.map(card => {
    const value = legacyNumberKeys ? raw?.[card.number] : raw?.[card.id];
    return [card.id, clampCount(value)];
  }));
}

function loadCounts(category) {
  try {
    const current = localStorage.getItem(storageKey(category.id));
    if (current !== null) return normalizeCounts(category, JSON.parse(current));

    // 旧版は通常100種だけを number キーで保存していたので、初回だけ自動移行する。
    if (category.id === 'normal') {
      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacy !== null) {
        const migrated = normalizeCounts(category, JSON.parse(legacy), true);
        localStorage.setItem(storageKey(category.id), JSON.stringify(migrated));
        return migrated;
      }
    }
  } catch {
    // 壊れた保存データはこのカテゴリだけ0枚から復旧する。
  }
  return emptyCounts(category);
}

function saveCounts(categoryId = activeCategoryId) {
  localStorage.setItem(storageKey(categoryId), JSON.stringify(countsByCategory[categoryId]));
}

function saveAllCounts() {
  for (const category of pack.categories) saveCounts(category.id);
}

function increment(cardId) {
  const counts = getCounts();
  counts[cardId] = clampCount(counts[cardId]) + 1;
  saveCounts();
  vibrate(8);
  updateCard(cardId);
  updateSummary();
  renderMissingList();
}

function decrement(cardId) {
  const counts = getCounts();
  if (counts[cardId] <= 0) return;
  counts[cardId] -= 1;
  saveCounts();
  vibrate(8);
  updateCard(cardId);
  updateSummary();
  renderMissingList();
}

function escapeAttribute(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function cardImageMarkup(card, className = 'card-thumb') {
  const firstImage = card.imageUrls?.[0] || '';
  return `
    <button class="card-image-button" type="button" aria-label="${escapeAttribute(card.code)} ${escapeAttribute(card.name)} の画像を拡大">
      <span class="card-image-placeholder" aria-hidden="true">${escapeAttribute(card.displayNo)}</span>
      <img class="${className}" src="${escapeAttribute(firstImage)}" alt="" loading="lazy" decoding="async">
      <span class="card-image-number" aria-hidden="true">${escapeAttribute(card.displayNo)}</span>
    </button>`;
}

function wireImageButton(container, card) {
  const button = container.querySelector('.card-image-button');
  const image = button.querySelector('img');
  const urls = card.imageUrls || [];
  let imageIndex = 0;

  const markLoaded = () => {
    button.classList.add('loaded');
    button.classList.remove('image-error');
  };
  const tryNext = () => {
    imageIndex += 1;
    if (imageIndex < urls.length) {
      image.src = urls[imageIndex];
      return;
    }
    button.classList.add('image-error');
  };

  image.addEventListener('load', markLoaded);
  image.addEventListener('error', tryNext);
  if (image.complete && image.naturalWidth > 0) markLoaded();

  button.addEventListener('click', () => openImageDialog(card));
}

function renderCardList() {
  const category = getCategory();
  const target = category.targetCopies;
  const fragment = document.createDocumentFragment();

  for (const card of category.cards) {
    const row = document.createElement('article');
    row.className = 'card-row';
    row.dataset.cardId = card.id;
    row.innerHTML = `
      ${cardImageMarkup(card)}
      <div class="card-meta">
        <p class="card-name"></p>
        <div class="card-sub">
          <span class="rarity"></span>
          <span class="card-code"></span>
          <span class="pips" aria-hidden="true"></span>
        </div>
      </div>
      <div class="count-controls">
        <button class="minus-button" type="button" aria-label="1枚減らす">−</button>
        <button class="count-box" type="button" aria-label="所持数を1枚増やす"><span><strong>0</strong>${category.mode === 'fourCon' ? `/${target}` : '枚'}</span></button>
      </div>`;

    row.querySelector('.card-name').textContent = card.name;
    row.querySelector('.rarity').textContent = card.rarity;
    row.querySelector('.card-code').textContent = card.code;
    row.querySelector('.pips').innerHTML = Array.from({ length: target }, () => '<i class="pip"></i>').join('');
    wireImageButton(row, card);

    row.querySelector('.count-box').addEventListener('click', () => increment(card.id));
    row.querySelector('.minus-button').addEventListener('click', () => decrement(card.id));
    fragment.append(row);
  }

  els.cardList.replaceChildren(fragment);
  category.cards.forEach(card => updateCard(card.id));
}

function updateCard(cardId) {
  const category = getCategory();
  const target = category.targetCopies;
  const counts = getCounts();
  const row = els.cardList.querySelector(`[data-card-id="${cardId}"]`);
  if (!row) return;

  const count = clampCount(counts[cardId]);
  row.classList.toggle('complete', count >= target);
  row.querySelector('.count-box strong').textContent = String(count);
  row.querySelector('.minus-button').disabled = count === 0;
  row.querySelectorAll('.pip').forEach((pip, index) => {
    pip.classList.toggle('on', index < Math.min(count, target));
  });

  const card = category.cards.find(item => item.id === cardId);
  row.querySelector('.count-box').setAttribute('aria-label', `${card?.name || ''} 所持${count}枚。タップで1枚増やす`);
}

function updateCategoryChrome() {
  const category = getCategory();
  const isFourCon = category.mode === 'fourCon';

  els.eyebrow.textContent = `DM26-EX3 / ${category.label}`;
  els.completionLabel.textContent = isFourCon ? '4コン完成' : '所持済み';
  els.helperText.innerHTML = '画像タップで拡大。<b>所持数をタップで +1枚</b>。';
  els.checkIncompleteButton.textContent = isFourCon ? '未完成へ' : '未所持へ';

  els.incompleteFilterButton.textContent = isFourCon ? '4コン不足' : '未所持';
  els.zeroFilterButton.hidden = !isFourCon;
  els.missingSegments.classList.toggle('single', !isFourCon);

  for (const button of els.categoryButtons) {
    const active = button.dataset.category === category.id;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
}

function updateSummary() {
  const category = getCategory();
  const target = category.targetCopies;
  const counts = getCounts();
  const values = category.cards.map(card => clampCount(counts[card.id]));
  const completed = values.filter(count => count >= target).length;
  const creditedCopies = values.reduce((sum, count) => sum + Math.min(count, target), 0);
  const totalCredited = category.cards.length * target;
  const missingCopies = totalCredited - creditedCopies;
  const incomplete = category.cards.length - completed;

  els.completionText.textContent = `${completed} / ${category.cards.length}`;
  els.progressBar.style.width = `${category.cards.length ? (completed / category.cards.length) * 100 : 0}%`;

  if (category.mode === 'fourCon') {
    els.ownedSummary.innerHTML = `所持 <b>${creditedCopies}</b> / ${totalCredited}`;
    els.missingSummary.innerHTML = `不足 <b>${missingCopies}</b>枚`;
  } else {
    els.ownedSummary.innerHTML = `所持種類 <b>${completed}</b> / ${category.cards.length}`;
    els.missingSummary.innerHTML = `未所持 <b>${incomplete}</b>種`;
  }

  els.missingBadge.textContent = String(incomplete);
  els.missingBadge.hidden = incomplete === 0;
}

function renderMissingList() {
  const category = getCategory();
  const target = category.targetCopies;
  const counts = getCounts();
  const isFourCon = category.mode === 'fourCon';

  if (!isFourCon) missingFilter = 'incomplete';

  const cards = category.cards.filter(card => {
    if (isFourCon && missingFilter === 'zero') return counts[card.id] === 0;
    return counts[card.id] < target;
  });

  if (isFourCon) {
    const missingCopies = cards.reduce((sum, card) => sum + (target - counts[card.id]), 0);
    els.missingListSummary.textContent = missingFilter === 'zero'
      ? `0枚のカード ${cards.length}種`
      : `未完成 ${cards.length}種 / あと ${missingCopies}枚`;
  } else {
    els.missingListSummary.textContent = `未所持 ${cards.length}種 / 全${category.cards.length}種`;
  }

  if (cards.length === 0) {
    const title = isFourCon
      ? (missingFilter === 'zero' ? '0枚のカードはありません' : '4コン完成！')
      : `${category.shortLabel} コンプ！`;
    const text = isFourCon
      ? (missingFilter === 'zero' ? '全種類を1枚以上持っています。' : '通常版100種がすべて4枚そろっています。')
      : `${category.label}をすべて1枚以上持っています。`;
    els.missingList.innerHTML = `<div class="empty-state"><strong>${escapeAttribute(title)}</strong>${escapeAttribute(text)}</div>`;
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const card of cards) {
    const row = document.createElement('article');
    row.className = 'missing-row';
    const count = counts[card.id];
    row.innerHTML = `
      ${cardImageMarkup(card, 'missing-thumb')}
      <div class="card-meta">
        <p class="card-name"></p>
        <div class="card-sub">
          <span class="rarity"></span>
          <span class="card-code"></span>
          <span>所持 ${count}${isFourCon ? `/${target}` : '枚'}</span>
        </div>
      </div>
      <div class="need-count">${isFourCon ? `あと ${target - count}` : '未所持'}</div>`;
    row.querySelector('.card-name').textContent = card.name;
    row.querySelector('.rarity').textContent = card.rarity;
    row.querySelector('.card-code').textContent = card.code;
    wireImageButton(row, card);
    fragment.append(row);
  }
  els.missingList.replaceChildren(fragment);
}

function openImageDialog(card) {
  const urls = card.imageUrls || [];
  let index = 0;

  els.imageDialogNo.textContent = `DM26-EX3 ${card.code} ・ ${card.rarity}`;
  els.imageDialogTitle.textContent = card.name;
  els.imageDialogImg.alt = `${card.name} のカード画像`;
  els.imageDialogImg.onerror = () => {
    index += 1;
    if (index < urls.length) {
      els.imageDialogImg.src = urls[index];
    } else {
      els.imageDialogImg.onerror = null;
    }
  };
  els.imageDialogImg.src = urls[0] || '';

  if (typeof els.imageDialog.showModal === 'function') {
    els.imageDialog.showModal();
  } else if (urls[0]) {
    window.open(urls[0], '_blank', 'noopener');
  }
}

function closeImageDialog() {
  els.imageDialogImg.onerror = null;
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

function switchCategory(categoryId) {
  if (!categoryMap.has(categoryId) || categoryId === activeCategoryId) {
    closeDataMenu();
    return;
  }

  activeCategoryId = categoryId;
  localStorage.setItem(ACTIVE_CATEGORY_KEY, activeCategoryId);
  missingFilter = 'incomplete';
  els.filterButtons.forEach(button => button.classList.toggle('active', button.dataset.missingFilter === 'incomplete'));
  updateCategoryChrome();
  renderCardList();
  updateSummary();
  renderMissingList();
  closeDataMenu();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function closeDataMenu() {
  els.dataMenu.hidden = true;
  els.moreButton.setAttribute('aria-expanded', 'false');
}

function exportBackup() {
  const data = {
    app: 'duema-4con-checker',
    version: BACKUP_VERSION,
    packId: pack.id,
    exportedAt: new Date().toISOString(),
    activeCategoryId,
    countsByCategory,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${pack.id}-checker-backup.json`;
  anchor.click();
  URL.revokeObjectURL(url);
  showToast('全カテゴリをバックアップしました');
}

async function importBackup(file) {
  try {
    const data = JSON.parse(await file.text());
    if (data?.app !== 'duema-4con-checker' || data?.packId !== pack.id) throw new Error('format');

    if (data.version >= 2 && data.countsByCategory) {
      for (const category of pack.categories) {
        countsByCategory[category.id] = normalizeCounts(category, data.countsByCategory[category.id] || {});
      }
      if (categoryMap.has(data.activeCategoryId)) activeCategoryId = data.activeCategoryId;
    } else if (data.counts) {
      // 旧バックアップは通常100種だけ復元し、追加レアリティの所持数には触れない。
      const normal = categoryMap.get('normal');
      countsByCategory.normal = normalizeCounts(normal, data.counts, true);
    } else {
      throw new Error('format');
    }

    saveAllCounts();
    localStorage.setItem(ACTIVE_CATEGORY_KEY, activeCategoryId);
    missingFilter = 'incomplete';
    updateCategoryChrome();
    renderCardList();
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
  if (button.hidden) return;
  missingFilter = button.dataset.missingFilter;
  els.filterButtons.forEach(item => item.classList.toggle('active', item === button));
  renderMissingList();
}));

els.checkIncompleteButton.addEventListener('click', () => {
  const category = getCategory();
  const counts = getCounts();
  const first = category.cards.find(card => counts[card.id] < category.targetCopies);
  if (!first) {
    showToast(category.mode === 'fourCon' ? '全100種が4コン完成しています' : `${category.label}はコンプリート済みです`);
    return;
  }
  els.cardList.querySelector(`[data-card-id="${first.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

els.moreButton.addEventListener('click', () => {
  const opening = els.dataMenu.hidden;
  els.dataMenu.hidden = !opening;
  els.moreButton.setAttribute('aria-expanded', String(opening));
});
els.categoryButtons.forEach(button => button.addEventListener('click', () => switchCategory(button.dataset.category)));
els.exportButton.addEventListener('click', exportBackup);
els.importInput.addEventListener('change', () => {
  const [file] = els.importInput.files;
  if (file) importBackup(file);
});

els.imageDialogClose.addEventListener('click', closeImageDialog);
els.imageDialog.addEventListener('click', event => {
  if (event.target === els.imageDialog) closeImageDialog();
});

updateCategoryChrome();
renderCardList();
updateSummary();
renderMissingList();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
