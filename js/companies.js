/* ==========================================================================
   Thailand Insurance Companies Directory Controller
   ทำเนียบบริษัทประกันภัยในประเทศไทย พร้อมโลโก้และจุดเด่น
   ========================================================================== */

window.InsuranceLib = window.InsuranceLib || {};

(function (ns) {
  const PAGE_SIZE = 12;
  const state = {
    filter: 'all', // all | life | nonlife | health | motor | digital
    search: '',
    expanded: false
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getFilteredCompanies() {
    const q = state.search.trim().toLowerCase();
    return (ns.COMPANIES || [])
      .filter((c) => {
        if (state.filter === 'life' && c.type !== 'life') return false;
        if (state.filter === 'nonlife' && c.type !== 'nonlife') return false;
        if (state.filter === 'health' && c.focusGroup !== 'health') return false;
        if (state.filter === 'motor' && c.focusGroup !== 'motor') return false;
        if (state.filter === 'digital' && c.focusGroup !== 'digital') return false;

        if (q) {
          const hay = `${c.nameTh} ${c.nameEn} ${c.shortCode} ${c.typeLabel} ${c.highlight} ${c.strengths.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.nameTh.localeCompare(b.nameTh, 'th'));
  }

  function renderFilterTabs() {
    const container = document.getElementById('company-filter-tabs');
    if (!container) return;

    const all = ns.COMPANIES || [];
    const tabs = [
      { id: 'all', label: 'ทั้งหมด', count: all.length },
      { id: 'life', label: 'ประกันชีวิต', count: all.filter((c) => c.type === 'life').length },
      { id: 'nonlife', label: 'ประกันวินาศภัย', count: all.filter((c) => c.type === 'nonlife').length },
      { id: 'health', label: 'หมวดสุขภาพ', count: all.filter((c) => c.focusGroup === 'health').length },
      { id: 'motor', label: 'หมวดรถยนต์/ทรัพย์สิน', count: all.filter((c) => c.focusGroup === 'motor').length },
      { id: 'digital', label: 'หมวดออนไลน์/เดินทาง', count: all.filter((c) => c.focusGroup === 'digital').length }
    ];

    container.innerHTML = tabs
      .map(
        (t) => `
        <button type="button" class="cat-pill ${state.filter === t.id ? 'active' : ''}" data-comp-filter="${t.id}">
          ${escapeHtml(t.label)}
          <span class="cat-count">${t.count}</span>
        </button>
      `
      )
      .join('');

    container.querySelectorAll('[data-comp-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filter = btn.getAttribute('data-comp-filter');
        state.expanded = false;
        renderFilterTabs();
        renderCompaniesGrid();
      });
    });
  }

  function renderCompaniesGrid() {
    const grid = document.getElementById('companies-grid');
    const countEl = document.getElementById('companies-count');
    const moreWrap = document.getElementById('companies-more-wrap');
    if (!grid) return;

    const list = getFilteredCompanies();
    const isSearching = state.search.trim().length > 0;
    const visibleList = state.expanded || isSearching ? list : list.slice(0, PAGE_SIZE);

    if (countEl) {
      countEl.textContent = `เรียงตามตัวอักษร ก–ฮ · แสดง ${visibleList.length} จาก ${list.length} บริษัท (ทั้งหมด ${(ns.COMPANIES || []).length} บริษัทในไทย)`;
    }

    if (list.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <p style="margin:0 0 8px; font-weight:700; color:var(--oic-blue);">ไม่พบบริษัทประกันที่ตรงกับคำค้นหา</p>
          <p style="margin:0; font-size:0.84rem;">ลองค้นหาด้วยชื่อสั้นๆ เช่น วิริยะ, AIA, เมืองไทย, กรุงเทพ, รถไฟฟ้า หรือ เดินทาง</p>
        </div>
      `;
      if (moreWrap) moreWrap.innerHTML = '';
      return;
    }

    grid.innerHTML = visibleList
      .map((c) => {
        const typeBadgeClass = c.type === 'life' ? 'badge-life' : 'badge-health';
        const logoUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(c.domain)}&sz=128`;
        const shortText = c.shortCode.slice(0, 6);

        return `
          <article class="company-card">
            <div class="company-card-head">
              <div class="company-logo-box" style="--brand-color: ${escapeHtml(c.brandColor)};">
                <img
                  src="${logoUrl}"
                  alt="โลโก้ ${escapeHtml(c.nameTh)}"
                  loading="lazy"
                  onerror="this.style.display='none'; this.nextElementSibling.style.display='grid';"
                >
                <span class="company-logo-fallback" style="display:none; background:${escapeHtml(c.brandColor)};">${escapeHtml(shortText)}</span>
              </div>
              <div class="company-head-info">
                <span class="badge ${typeBadgeClass}" style="margin-bottom:4px;">${escapeHtml(c.typeLabel)}</span>
                <h3 class="company-name-th">${escapeHtml(c.nameTh)}</h3>
                <div class="company-name-en">${escapeHtml(c.nameEn)}</div>
              </div>
            </div>

            <div class="company-highlight-box">
              <div class="company-highlight-label">กลุ่มผลิตภัณฑ์และบริการหลัก</div>
              <p class="company-highlight-text">${escapeHtml(c.highlight)}</p>
            </div>

            <div class="company-strengths">
              ${c.strengths.map((s) => `<span class="strength-chip">${escapeHtml(s)}</span>`).join('')}
            </div>

            <div class="company-card-foot">
              <a href="${escapeHtml(c.website)}" target="_blank" rel="noopener noreferrer" class="btn-outline company-web-btn">
                เว็บไซต์ทางการ ↗
              </a>
            </div>
          </article>
        `;
      })
      .join('');

    if (moreWrap) {
      const remaining = list.length - visibleList.length;
      if (remaining > 0) {
        moreWrap.innerHTML = `
          <button type="button" class="btn-primary" id="companies-show-more" style="min-width:240px;">
            ดูเพิ่มทั้งหมด (อีก ${remaining} บริษัท) ↓
          </button>
        `;
        const btn = document.getElementById('companies-show-more');
        if (btn) {
          btn.addEventListener('click', () => {
            state.expanded = true;
            renderCompaniesGrid();
          });
        }
      } else if (state.expanded && list.length > PAGE_SIZE) {
        moreWrap.innerHTML = `
          <button type="button" class="btn-outline" id="companies-show-less">
            ย่อรายการบริษัท ↑
          </button>
        `;
        const btn = document.getElementById('companies-show-less');
        if (btn) {
          btn.addEventListener('click', () => {
            state.expanded = false;
            renderCompaniesGrid();
            const sec = document.getElementById('companies-section');
            if (sec) sec.scrollIntoView({ behavior: 'smooth' });
          });
        }
      } else {
        moreWrap.innerHTML = '';
      }
    }
  }

  function init() {
    renderFilterTabs();
    renderCompaniesGrid();

    const searchInput = document.getElementById('company-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        state.search = searchInput.value;
        renderCompaniesGrid();
      });
    }
  }

  document.addEventListener('DOMContentLoaded', init);
  ns.CompaniesDirectory = { init };
})(window.InsuranceLib);
