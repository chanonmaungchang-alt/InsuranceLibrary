/* ==========================================================================
   Compare Module · ระบบเปรียบเทียบแผนประกัน 2-3 แผนข้างกัน
   ========================================================================== */

window.InsuranceLib = window.InsuranceLib || {};

(function (ns) {
  const MAX_COMPARE = 3;
  let selectedIds = [];

  function getSelectedIds() {
    return selectedIds.slice();
  }

  function isSelected(id) {
    return selectedIds.includes(id);
  }

  function toggle(id) {
    if (selectedIds.includes(id)) {
      selectedIds = selectedIds.filter((item) => item !== id);
    } else {
      if (selectedIds.length >= MAX_COMPARE) {
        alert('เลือกเปรียบเทียบได้สูงสุด 3 แผนพร้อมกันครับ (กรุณานำแผนเดิมออกก่อน 1 แผน)');
        return false;
      }
      selectedIds.push(id);
    }
    syncUI();
    return true;
  }

  function setPreset(ids) {
    selectedIds = ids.slice(0, MAX_COMPARE);
    syncUI();
    const section = document.getElementById('compare-section');
    if (section) section.scrollIntoView({ behavior: 'smooth' });
  }

  function clear() {
    selectedIds = [];
    syncUI();
  }

  function syncUI() {
    // Update nav badges (desktop + mobile bottom nav)
    const navBadge = document.getElementById('nav-compare-count');
    if (navBadge) navBadge.textContent = String(selectedIds.length);
    const mobileBadge = document.getElementById('mobile-compare-count');
    if (mobileBadge) {
      mobileBadge.textContent = String(selectedIds.length);
      mobileBadge.classList.toggle('has-items', selectedIds.length > 0);
    }

    // Update floating compare bar
    const bar = document.getElementById('floating-compare-bar');
    const barText = document.getElementById('floating-compare-text');
    if (bar && barText) {
      if (selectedIds.length > 0) {
        bar.classList.add('visible');
        barText.textContent = `เลือกเปรียบเทียบแล้ว ${selectedIds.length}/${MAX_COMPARE} แผน`;
      } else {
        bar.classList.remove('visible');
      }
    }

    // Sync card toggle buttons
    document.querySelectorAll('[data-compare-btn]').forEach((btn) => {
      const pid = btn.getAttribute('data-compare-btn');
      const active = selectedIds.includes(pid);
      btn.classList.toggle('is-selected', active);
      btn.textContent = active ? '✓ เลือกเทียบแล้ว' : '+ เปรียบเทียบ';
    });

    renderCompareTable();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderCompareTable() {
    const container = document.getElementById('compare-container');
    if (!container) return;

    const policies = selectedIds
      .map((id) => ns.POLICIES.find((p) => p.id === id))
      .filter(Boolean);

    if (policies.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p style="margin:0 0 12px; font-weight:600; color:var(--oic-blue);">
            ยังไม่ได้เลือกแผนประกันสำหรับเปรียบเทียบ
          </p>
          <p style="margin:0 0 18px; font-size:0.88rem;">
            กดปุ่ม <strong>"+ เปรียบเทียบ"</strong> บนการ์ดแผนประกันด้านบน เลือกได้ 2–3 แผน หรือลองกดชุดตัวอย่างด้านล่างได้เลยครับ
          </p>
          <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:10px;">
            <button type="button" class="btn-outline" data-preset="hlth-lumpsum-5m,hlth-opd-copay">
              ลองเทียบ: ประกันสุขภาพเหมาจ่าย vs IPD+OPD
            </button>
            <button type="button" class="btn-outline" data-preset="motor-type1-full,motor-type2plus">
              ลองเทียบ: ประกันรถยนต์ ชั้น 1 vs ชั้น 2+
            </button>
            <button type="button" class="btn-outline" data-preset="ci-multistage-50,ci-cancer-focus">
              ลองเทียบ: โรคร้ายแรง 50 โรค vs มะเร็งเฉพาะทาง
            </button>
          </div>
        </div>
      `;

      container.querySelectorAll('[data-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ids = btn.getAttribute('data-preset').split(',');
          setPreset(ids);
        });
      });
      return;
    }

    const headerCols = policies
      .map(
        (p) => `
        <th>
          <div style="font-size:0.75rem; opacity:0.85;">${escapeHtml(p.categoryLabel)} · ${escapeHtml(p.oicCode)}</div>
          <div style="font-size:0.96rem; margin-top:4px;">${escapeHtml(p.name)}</div>
          <button type="button" class="compare-remove-btn" data-remove-compare="${escapeHtml(p.id)}">นำออก ✕</button>
        </th>`
      )
      .join('');

    const row = (label, renderCell) => `
      <tr>
        <th>${label}</th>
        ${policies.map((p) => `<td>${renderCell(p)}</td>`).join('')}
      </tr>
    `;

    container.innerHTML = `
      <div class="mobile-swipe-hint">← ปัดซ้าย-ขวาเพื่อเทียบรายละเอียดทุกแผน →</div>
      <div class="compare-table-wrap">
        <table class="compare-table">
          <thead>
            <tr>
              <th>หัวข้อเปรียบเทียบ</th>
              ${headerCols}
            </tr>
          </thead>
          <tbody>
            ${row('บริษัท / แหล่งอ้างอิง', (p) => escapeHtml(p.company))}
            ${row('เบี้ยประกันประมาณการ', (p) => `<strong>${escapeHtml(p.premiumEstimate)}</strong>`)}
            ${row('วงเงินคุ้มครองหลัก', (p) => `<strong style="color:var(--oic-blue);">${escapeHtml(p.maxCoverage)}</strong>`)}
            ${row('ระยะเวลารอคอย', (p) => escapeHtml(p.waitingPeriod))}
            ${row('จุดเด่นสำคัญ', (p) => `<ul class="policy-highlights">${p.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>`)}
            ${row('ตารางความคุ้มครองย่อย', (p) =>
              p.coverageTable
                .map(
                  (c) =>
                    `<div style="margin-bottom:8px;"><strong>${escapeHtml(c.item)}:</strong> ${escapeHtml(c.limit)}<div style="font-size:0.78rem; color:var(--text-muted);">${escapeHtml(c.note)}</div></div>`
                )
                .join('')
            )}
            ${row('ข้อยกเว้นสำคัญ', (p) => `<ul class="exclusion-list-mini">${p.exclusions.map((e) => `<li>${escapeHtml(e)}</li>`).join('')}</ul>`)}
            ${row('เอกสารต้นฉบับ คปภ.', (p) => `
              <div style="font-size:0.82rem; margin-bottom:8px;">${escapeHtml(p.sourceTitle)}<br><span style="color:var(--text-muted);">${escapeHtml(p.sourcePages)}</span></div>
              <div style="display:flex; flex-wrap:wrap; gap:6px;">
                ${
                  p.oicPdfUrl
                    ? `<a href="${escapeHtml(p.oicPdfUrl)}" target="_blank" rel="noopener noreferrer" class="btn-primary" style="padding:6px 11px; font-size:0.78rem;">PDF คปภ. ↗</a>`
                    : ''
                }
                <button type="button" class="btn-outline" style="padding:6px 11px; font-size:0.78rem;" data-open-policy="${escapeHtml(p.id)}">อ่านสรุป</button>
              </div>
            `)}
          </tbody>
        </table>
      </div>
    `;

    container.querySelectorAll('[data-remove-compare]').forEach((btn) => {
      btn.addEventListener('click', () => toggle(btn.getAttribute('data-remove-compare')));
    });

    container.querySelectorAll('[data-open-policy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (ns.openPolicyModal) ns.openPolicyModal(btn.getAttribute('data-open-policy'), 'doc');
      });
    });
  }

  ns.Compare = {
    getSelectedIds,
    isSelected,
    toggle,
    setPreset,
    clear,
    syncUI
  };
})(window.InsuranceLib);
