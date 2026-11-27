/* ==========================================================================
   Main App Controller · ลองไซซ์ดิ · InsuranceLibrary (Phase 1)
   ========================================================================== */

window.InsuranceLib = window.InsuranceLib || {};

(function (ns) {
  const state = {
    category: 'all',
    company: 'all',
    search: '',
    sort: 'updated-desc',
    activeModalPolicyId: null,
    activeModalTab: 'overview'
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getBadgeClass(categoryId) {
    const found = ns.CATEGORIES.find((c) => c.id === categoryId);
    return found ? found.badgeClass : 'badge-health';
  }

  function getFilteredPolicies() {
    const q = state.search.trim().toLowerCase();

    let list = ns.POLICIES.filter((p) => {
      if (state.category !== 'all' && p.category !== state.category) return false;
      if (state.company !== 'all' && p.company !== state.company) return false;
      if (q) {
        const haystack = [
          p.name,
          p.company,
          p.categoryLabel,
          p.oicCode,
          p.maxCoverage,
          p.waitingPeriod,
          p.highlights.join(' '),
          p.exclusions.join(' '),
          p.keywords.join(' '),
          p.coverageTable.map((c) => `${c.item} ${c.limit} ${c.note}`).join(' ')
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (state.sort === 'updated-desc') {
      list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    } else if (state.sort === 'name-asc') {
      list.sort((a, b) => a.name.localeCompare(b.name, 'th'));
    }

    return list;
  }

  function renderCategoryTabs() {
    const container = document.getElementById('category-tabs');
    if (!container) return;

    container.innerHTML = ns.CATEGORIES.map((cat) => {
      const count =
        cat.id === 'all'
          ? ns.POLICIES.length
          : ns.POLICIES.filter((p) => p.category === cat.id).length;
      const isActive = state.category === cat.id ? 'active' : '';
      return `
        <button type="button" class="cat-pill ${isActive}" data-cat="${cat.id}">
          ${escapeHtml(cat.label)}
          <span class="cat-count">${count}</span>
        </button>
      `;
    }).join('');

    container.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.category = btn.getAttribute('data-cat');
        renderCategoryTabs();
        renderPolicyGrid();
      });
    });
  }

  function populateCompanyFilter() {
    const select = document.getElementById('company-filter');
    if (!select) return;
    const companies = [...new Set(ns.POLICIES.map((p) => p.company))];
    select.innerHTML =
      '<option value="all">ทุกบริษัท / แหล่งอ้างอิง</option>' +
      companies.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');

    select.addEventListener('change', () => {
      state.company = select.value;
      renderPolicyGrid();
    });
  }

  function renderPolicyGrid() {
    const grid = document.getElementById('policy-grid');
    const countEl = document.getElementById('result-count');
    if (!grid) return;

    const items = getFilteredPolicies();
    if (countEl) {
      countEl.textContent = `แสดง ${items.length} จากทั้งหมด ${ns.POLICIES.length} แผนประกัน`;
    }

    if (items.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <p style="margin:0 0 10px; font-weight:700; color:var(--oic-blue);">ไม่พบแผนประกันที่ตรงกับเงื่อนไขการค้นหา</p>
          <p style="margin:0 0 14px; font-size:0.88rem;">ลองล้างคำค้นหาหรือเปลี่ยนหมวดหมู่ประกันดูนะครับ</p>
          <button type="button" class="btn-outline" id="reset-filters-btn">ล้างตัวกรองทั้งหมด</button>
        </div>
      `;
      const resetBtn = document.getElementById('reset-filters-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', resetFilters);
      }
      return;
    }

    grid.innerHTML = items
      .map((p) => {
        const selected = ns.Compare.isSelected(p.id);
        return `
          <article class="policy-card">
            <div class="card-top-meta">
              <span class="badge ${getBadgeClass(p.category)}">${escapeHtml(p.categoryLabel)}</span>
              <span class="oic-code-tag">${escapeHtml(p.oicCode)}</span>
            </div>

            <div>
              <div class="policy-company">${escapeHtml(p.company)}</div>
              <h3 class="policy-name">${escapeHtml(p.name)}</h3>
            </div>

            <div class="policy-metrics">
              <div>
                <span class="metric-label">ความคุ้มครองหลัก</span>
                <span class="metric-value">${escapeHtml(p.maxCoverage)}</span>
              </div>
              <div>
                <span class="metric-label">เบี้ยประมาณการ</span>
                <span class="metric-value">${escapeHtml(p.premiumEstimate)}</span>
              </div>
            </div>

            <ul class="policy-highlights">
              ${p.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
            </ul>

            <div class="policy-footer">
              <div class="policy-updated">
                <span>เอกสาร คปภ. · อัปเดต ${escapeHtml(p.updatedAt)}</span>
                <span>Markdown / PDF Ready</span>
              </div>
              <div class="card-actions">
                <button type="button" class="btn-secondary" data-view-policy="${escapeHtml(p.id)}">
                  ดูรายละเอียด &amp; เอกสาร
                </button>
                <button type="button" class="btn-outline ${selected ? 'is-selected' : ''}" data-compare-btn="${escapeHtml(p.id)}">
                  ${selected ? '✓ เลือกเทียบแล้ว' : '+ เปรียบเทียบ'}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-view-policy]').forEach((btn) => {
      btn.addEventListener('click', () => openPolicyModal(btn.getAttribute('data-view-policy'), 'overview'));
    });

    grid.querySelectorAll('[data-compare-btn]').forEach((btn) => {
      btn.addEventListener('click', () => ns.Compare.toggle(btn.getAttribute('data-compare-btn')));
    });
  }

  function renderKnowledgeBaseFiles() {
    const container = document.getElementById('kb-files-grid');
    if (!container) return;

    // Show all 10 unique OIC PDF documents
    const seen = new Set();
    const uniqueDocs = [];
    ns.POLICIES.forEach((p) => {
      const key = p.oicPdfUrl || p.sourceFile;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueDocs.push(p);
      }
    });

    container.innerHTML = uniqueDocs
      .map(
        (p) => `
        <div class="kb-file-card">
          <div class="card-top-meta">
            <span class="badge ${getBadgeClass(p.category)}">${escapeHtml(p.categoryLabel)}</span>
            <span class="oic-code-tag">PDF ตัวจริง คปภ.</span>
          </div>
          <div style="font-weight:700; color:var(--oic-blue); font-size:0.94rem; line-height:1.4;">${escapeHtml(p.sourceTitle)}</div>
          <div class="kb-file-path">${escapeHtml(p.sourceFile)}</div>
          <div class="kb-file-actions" style="flex-wrap:wrap;">
            ${
              p.oicPdfUrl
                ? `<a href="${escapeHtml(p.oicPdfUrl)}" target="_blank" rel="noopener noreferrer" class="btn-primary" style="flex:1; padding:8px 12px; font-size:0.82rem;">เปิด PDF จริง คปภ. ↗</a>`
                : ''
            }
            <button type="button" class="btn-outline" style="padding:8px 12px; font-size:0.82rem;" data-kb-preview="${escapeHtml(p.id)}">อ่านสรุป</button>
          </div>
        </div>
      `
      )
      .join('');

    container.querySelectorAll('[data-kb-preview]').forEach((btn) => {
      btn.addEventListener('click', () => openPolicyModal(btn.getAttribute('data-kb-preview'), 'doc'));
    });
  }

  function downloadPolicyMarkdown(policyId) {
    const policy = ns.POLICIES.find((p) => p.id === policyId);
    if (!policy) return;
    const blob = new Blob([policy.documentMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${policy.oicCode.replace(/[^\w-]/g, '_')}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function openPolicyModal(policyId, initialTab) {
    const policy = ns.POLICIES.find((p) => p.id === policyId);
    if (!policy) return;

    state.activeModalPolicyId = policyId;
    state.activeModalTab = initialTab || 'overview';

    const backdrop = document.getElementById('policy-modal');
    const titleEl = document.getElementById('modal-policy-title');
    const metaEl = document.getElementById('modal-policy-meta');
    if (titleEl) titleEl.textContent = policy.name;
    if (metaEl) metaEl.textContent = `${policy.categoryLabel} · ${policy.company} · รหัส ${policy.oicCode}`;

    renderModalTabContent();
    if (backdrop) backdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closePolicyModal() {
    const backdrop = document.getElementById('policy-modal');
    if (backdrop) backdrop.classList.remove('open');
    document.body.style.overflow = '';
  }

  function renderModalTabContent() {
    const policy = ns.POLICIES.find((p) => p.id === state.activeModalPolicyId);
    const bodyEl = document.getElementById('modal-body');
    if (!policy || !bodyEl) return;

    document.querySelectorAll('[data-modal-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-modal-tab') === state.activeModalTab);
    });

    if (state.activeModalTab === 'overview') {
      bodyEl.innerHTML = `
        <div class="policy-metrics" style="margin-bottom:16px;">
          <div>
            <span class="metric-label">วงเงินความคุ้มครองหลัก</span>
            <span class="metric-value">${escapeHtml(policy.maxCoverage)}</span>
          </div>
          <div>
            <span class="metric-label">เบี้ยประกันประมาณการ</span>
            <span class="metric-value">${escapeHtml(policy.premiumEstimate)}</span>
          </div>
        </div>
        <p style="margin:0 0 14px; font-size:0.9rem;">
          <strong>ระยะเวลารอคอย (Waiting Period):</strong> ${escapeHtml(policy.waitingPeriod)}
        </p>
        <h4 style="margin:0 0 8px; color:var(--oic-blue);">ตารางความคุ้มครองโดยสรุป</h4>
        <table class="coverage-table">
          <thead>
            <tr>
              <th>รายการความคุ้มครอง</th>
              <th>วงเงิน / เงื่อนไข</th>
              <th>หมายเหตุ</th>
            </tr>
          </thead>
          <tbody>
            ${policy.coverageTable
              .map(
                (c) => `
              <tr>
                <td><strong>${escapeHtml(c.item)}</strong></td>
                <td>${escapeHtml(c.limit)}</td>
                <td style="color:var(--text-secondary);">${escapeHtml(c.note)}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      `;
    } else if (state.activeModalTab === 'exclusions') {
      bodyEl.innerHTML = `
        <div class="exclusion-alert">
          <h4>ข้อยกเว้นสำคัญที่ควรตรวจสอบก่อนทำประกัน</h4>
          <ul style="margin:0; padding-left:20px; display:flex; flex-direction:column; gap:6px;">
            ${policy.exclusions.map((e) => `<li>${escapeHtml(e)}</li>`).join('')}
          </ul>
        </div>
        <p style="margin:14px 0 0; font-size:0.84rem; color:var(--text-muted);">
          หมายเหตุ: ข้อยกเว้นข้างต้นเป็นสรุปสาระสำคัญจากเอกสารอ้างอิง ${escapeHtml(policy.sourceTitle)} (${escapeHtml(policy.sourcePages)}) กรุณาตรวจสอบรายละเอียดฉบับเต็มในกรมธรรม์จริงก่อนตัดสินใจ
        </p>
      `;
    } else {
      bodyEl.innerHTML = `
        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; margin-bottom:14px;">
          <div>
            <div style="font-weight:700; color:var(--oic-blue);">${escapeHtml(policy.sourceTitle)}</div>
            <div style="font-size:0.8rem; color:var(--text-muted);">ไฟล์สรุป: ${escapeHtml(policy.sourceFile)} · ${escapeHtml(policy.sourcePages)}</div>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:8px;">
            ${
              policy.oicPdfUrl
                ? `<a href="${escapeHtml(policy.oicPdfUrl)}" target="_blank" rel="noopener noreferrer" class="btn-primary" style="padding:8px 14px; font-size:0.84rem;">เปิด PDF จริง คปภ. ↗</a>`
                : ''
            }
            ${
              policy.oicPageUrl
                ? `<a href="${escapeHtml(policy.oicPageUrl)}" target="_blank" rel="noopener noreferrer" class="btn-outline" style="padding:8px 12px; font-size:0.82rem;">หน้าหมวด คปภ. ↗</a>`
                : ''
            }
            <button type="button" class="btn-outline" id="modal-download-md" style="padding:8px 12px; font-size:0.82rem;">โหลด .md</button>
          </div>
        </div>
        <div class="markdown-preview">${escapeHtml(policy.documentMarkdown)}</div>
      `;
      const dlBtn = document.getElementById('modal-download-md');
      if (dlBtn) {
        dlBtn.addEventListener('click', () => downloadPolicyMarkdown(policy.id));
      }
    }

    const modalCompareBtn = document.getElementById('modal-compare-toggle');
    if (modalCompareBtn) {
      const selected = ns.Compare.isSelected(policy.id);
      modalCompareBtn.textContent = selected ? '✓ อยู่ในรายการเปรียบเทียบแล้ว' : '+ เพิ่มเข้าตารางเปรียบเทียบ';
      modalCompareBtn.classList.toggle('is-selected', selected);
    }
  }

  function resetFilters() {
    state.category = 'all';
    state.company = 'all';
    state.search = '';
    const searchInput = document.getElementById('hero-search-input');
    const companySelect = document.getElementById('company-filter');
    if (searchInput) searchInput.value = '';
    if (companySelect) companySelect.value = 'all';
    renderCategoryTabs();
    renderPolicyGrid();
  }

  function initEvents() {
    // Search input
    const searchForm = document.getElementById('hero-search-form');
    const searchInput = document.getElementById('hero-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        state.search = searchInput.value;
        renderPolicyGrid();
      });
    }
    if (searchForm) {
      searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const libSec = document.getElementById('library-section');
        if (libSec) libSec.scrollIntoView({ behavior: 'smooth' });
      });
    }

    // Quick search chips
    document.querySelectorAll('[data-quick-search]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const kw = chip.getAttribute('data-quick-search');
        state.search = kw;
        state.category = 'all';
        if (searchInput) searchInput.value = kw;
        renderCategoryTabs();
        renderPolicyGrid();
        const libSec = document.getElementById('library-section');
        if (libSec) libSec.scrollIntoView({ behavior: 'smooth' });
      });
    });

    // Sort select
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
      sortSelect.addEventListener('change', () => {
        state.sort = sortSelect.value;
        renderPolicyGrid();
      });
    }

    // Mobile bottom nav active state
    const bottomNavLinks = document.querySelectorAll('[data-bottom-nav]');
    bottomNavLinks.forEach((link) => {
      link.addEventListener('click', () => {
        bottomNavLinks.forEach((el) => el.classList.remove('active'));
        link.classList.add('active');
      });
    });

    if ('IntersectionObserver' in window && bottomNavLinks.length > 0) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = entry.target.id;
              bottomNavLinks.forEach((el) => {
                el.classList.toggle('active', el.getAttribute('data-bottom-nav') === id);
              });
            }
          });
        },
        { rootMargin: '-35% 0px -55% 0px' }
      );
      ['library-section', 'companies-section', 'compare-section', 'kb-section'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) observer.observe(el);
      });
    }

    // Modal controls
    const closeBtn = document.getElementById('modal-close-btn');
    const closeFooterBtn = document.getElementById('modal-close-footer');
    const backdrop = document.getElementById('policy-modal');
    if (closeBtn) closeBtn.addEventListener('click', closePolicyModal);
    if (closeFooterBtn) closeFooterBtn.addEventListener('click', closePolicyModal);
    if (backdrop) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closePolicyModal();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closePolicyModal();
    });

    document.querySelectorAll('[data-modal-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeModalTab = btn.getAttribute('data-modal-tab');
        renderModalTabContent();
      });
    });

    const modalCompareBtn = document.getElementById('modal-compare-toggle');
    if (modalCompareBtn) {
      modalCompareBtn.addEventListener('click', () => {
        if (!state.activeModalPolicyId) return;
        ns.Compare.toggle(state.activeModalPolicyId);
        renderModalTabContent();
      });
    }

    // Floating compare bar buttons
    const goCompareBtn = document.getElementById('go-compare-btn');
    const clearCompareBtn = document.getElementById('clear-compare-btn');
    if (goCompareBtn) {
      goCompareBtn.addEventListener('click', () => {
        const sec = document.getElementById('compare-section');
        if (sec) sec.scrollIntoView({ behavior: 'smooth' });
      });
    }
    if (clearCompareBtn) {
      clearCompareBtn.addEventListener('click', () => ns.Compare.clear());
    }
  }

  ns.openPolicyModal = openPolicyModal;

  document.addEventListener('DOMContentLoaded', () => {
    renderCategoryTabs();
    populateCompanyFilter();
    renderPolicyGrid();
    renderKnowledgeBaseFiles();
    ns.Compare.syncUI();
    initEvents();
  });
})(window.InsuranceLib);
