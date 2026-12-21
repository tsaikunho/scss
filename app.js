/* ── 章節資料 ─────────────────────────────────────────────── */
const TOTAL = 14;
const titles = [
  '',
  '認識 SCSS', '語法基礎', '變數 Variables', '插值 Interpolation',
  '樣式規則', '@use 模組系統', '@forward 轉發', 'Mixin 混合器',
  'Function 函數', '@extend 繼承', '流程控制', '運算符',
  '內建模組', '最佳實踐'
];
let cur = 1;
let _searchResults = [];

/* ── 章節導覽 ─────────────────────────────────────────────── */
function goTo(n) {
  document.getElementById('ch' + cur)?.classList.remove('active');
  document.getElementById('n' + cur)?.classList.remove('active');
  cur = n;
  document.getElementById('ch' + n)?.classList.add('active');
  document.getElementById('n' + n)?.classList.add('active');
  document.getElementById('tt').textContent = titles[n];
  document.getElementById('pf').style.width = (n / TOTAL * 100) + '%';
  window.scrollTo(0, 0);
  closeSb();
  // 切換章節時才 highlight（惰性）
  document.querySelectorAll('#ch' + n + ' pre code:not(.hljs)').forEach(b => hljs.highlightElement(b));
}

/* ── 側邊欄（手機）─────────────────────────────────────────── */
function toggleSb() {
  document.getElementById('sb').classList.toggle('open');
  document.getElementById('ov').classList.toggle('show');
}
function closeSb() {
  document.getElementById('sb').classList.remove('open');
  document.getElementById('ov').classList.remove('show');
}

/* ── 側欄章節過濾（標題關鍵字）────────────────────────────── */
function filterNav(q) {
  q = q.toLowerCase();
  document.querySelectorAll('.nav-item[data-k]').forEach(el => {
    el.style.display = (!q || el.dataset.k.includes(q)) ? '' : 'none';
  });
}

/* ── 複製程式碼 ───────────────────────────────────────────── */
function cp(btn) {
  const code = btn.closest('.cb').querySelector('code').innerText;
  navigator.clipboard.writeText(code).then(() => {
    btn.textContent = '已複製！';
    setTimeout(() => btn.textContent = '複製', 1500);
  }).catch(() => {
    btn.textContent = '失敗';
    setTimeout(() => btn.textContent = '複製', 1500);
  });
}

/* ── 全文搜尋 ─────────────────────────────────────────────── */
function openSearch() {
  document.getElementById('so').classList.add('open');
  setTimeout(() => document.getElementById('sq').focus(), 60);
}

function closeSearch() {
  document.getElementById('so').classList.remove('open');
  document.getElementById('sq').value = '';
  document.getElementById('sr').innerHTML = '<div class="sr-empty">輸入關鍵字以搜尋所有章節內容</div>';
  _searchResults = [];
}

function soClick(e) {
  if (e.target === document.getElementById('so')) closeSearch();
}

let _searchTimer;
function doSearch(q) {
  clearTimeout(_searchTimer);
  _searchTimer = setTimeout(() => runSearch(q), 180);
}

function runSearch(q) {
  const sr = document.getElementById('sr');
  const hint = document.getElementById('sh');
  q = q.trim();

  if (!q) {
    sr.innerHTML = '<div class="sr-empty">輸入關鍵字以搜尋所有章節內容</div>';
    if (hint) hint.textContent = '';
    return;
  }

  const qLow = q.toLowerCase();
  const results = [];

  for (let i = 1; i <= TOTAL; i++) {
    const ch = document.getElementById('ch' + i);
    if (!ch) continue;

    // 章節標題
    const chTitleEl = ch.querySelector('.ch-title');
    if (chTitleEl && chTitleEl.textContent.toLowerCase().includes(qLow)) {
      results.push({ ch: i, heading: '章節標題', ctx: mkSnippet(chTitleEl.textContent, q), el: chTitleEl });
    }

    // h2、h3、p、li、td、th
    ch.querySelectorAll('h2, h3, p, li, td, th').forEach(el => {
      const text = el.textContent;
      if (!text.toLowerCase().includes(qLow)) return;

      // 找最近的 h2/h3 作為上下文標題
      let heading = findHeading(el, ch);

      // h2 本身不重複記錄（已作為 heading）
      if (el.tagName === 'H2') {
        results.push({ ch: i, heading: el.textContent.trim(), ctx: '', el });
      } else {
        results.push({ ch: i, heading, ctx: mkSnippet(text, q), el });
      }
    });
  }

  // 去重（同章節+heading+ctx前30字）
  const seen = new Set();
  _searchResults = results.filter(r => {
    const key = r.ch + '|' + r.heading + '|' + r.ctx.slice(0, 30);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 40);

  if (!_searchResults.length) {
    sr.innerHTML = `<div class="sr-empty">找不到「${esc(q)}」相關內容</div>`;
    return;
  }

  if (hint) hint.textContent = `找到 ${_searchResults.length} 筆結果`;

  sr.innerHTML = _searchResults.map((r, idx) => `
    <div class="sri" tabindex="0" onclick="jumpTo(${idx})" onkeydown="if(event.key==='Enter')jumpTo(${idx})">
      <div class="sri-ch">第 ${String(r.ch).padStart(2, '0')} 章 · ${titles[r.ch]}</div>
      ${r.heading ? `<div class="sri-h">${esc(r.heading)}</div>` : ''}
      ${r.ctx ? `<div class="sri-ctx">${r.ctx}</div>` : ''}
    </div>`
  ).join('');
}

function jumpTo(idx) {
  const r = _searchResults[idx];
  if (!r) return;
  closeSearch();
  goTo(r.ch);
  // 等章節切換動畫後滾動並高亮
  setTimeout(() => {
    r.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    r.el.classList.add('search-hl');
    setTimeout(() => r.el.classList.remove('search-hl'), 2200);
  }, 350);
}

/* ── helpers ──────────────────────────────────────────────── */
function findHeading(el, root) {
  let node = el;
  while (node && node !== root) {
    let sib = node.previousElementSibling;
    while (sib) {
      if (sib.tagName === 'H2') return sib.textContent.trim();
      if (sib.tagName === 'H3') return sib.textContent.trim();
      sib = sib.previousElementSibling;
    }
    node = node.parentElement;
  }
  return '';
}

function mkSnippet(text, q) {
  text = text.replace(/\s+/g, ' ').trim();
  const low = text.toLowerCase();
  const qi = low.indexOf(q.toLowerCase());
  if (qi === -1) return esc(text.slice(0, 100));
  const start = Math.max(0, qi - 48);
  const end = Math.min(text.length, qi + q.length + 48);
  const snippet = (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
  const re = new RegExp('(' + escRe(q) + ')', 'gi');
  return esc(snippet).replace(re, '<mark>$1</mark>');
}

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function escRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/* ── 鍵盤快捷鍵 ───────────────────────────────────────────── */
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    openSearch();
  }
  if (e.key === 'Escape') closeSearch();
});

/* ── highlight.js 初始化 ──────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  hljs.configure({ ignoreUnescapedHTML: true });
  // 先 highlight 第一章，其他章節切換時才處理
  document.querySelectorAll('#ch1 pre code').forEach(b => hljs.highlightElement(b));
});
