/**
 * RENTORA PG MANAGEMENT MODULE - UI & ROUTER CONTROLLER (PHASE 1)
 * Renders PG Owner Dashboard, Multi-PG Management, Business Switcher,
 * Settings, Profile, Help & Support, and Phase 2+ Placeholder Routes.
 */

(function () {
  'use strict';

  const PG_ROUTES = {
    dashboard: { title: 'PG Dashboard', hash: '#pg/dashboard' },
    'add-property': { title: 'Add PG Property', hash: '#pg/add-property' },
    rooms: { title: 'Rooms & Beds', hash: '#pg/rooms' },
    tenants: { title: 'PG Tenants', hash: '#pg/tenants' },
    'bed-transfer': { title: 'Bed Transfer', hash: '#pg/bed-transfer' },
    billing: { title: 'Billing & PDF', hash: '#pg/billing' },
    reports: { title: 'PG Reports', hash: '#pg/reports' },
    settings: { title: 'PG Settings', hash: '#pg/settings' },
    profile: { title: 'Owner Profile', hash: '#pg/profile' },
    support: { title: 'Help & Support', hash: '#pg/support' }
  };

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function svc() {
    return window.RentoraPGService;
  }

  function toast(msg, type) {
    if (typeof window.showRentoraToast === 'function') {
      window.showRentoraToast(msg, type);
    }
  }

  function getCurrentUser() {
    return window.__rentoraState ? window.__rentoraState.currentUser : null;
  }

  function getOwnerBusinessConfig() {
    if (typeof window.getRentoraOwnerBusinessConfig === 'function') {
      return window.getRentoraOwnerBusinessConfig();
    }
    return {
      businessTypes: ['property'],
      defaultBusiness: 'property',
      activeBusiness: 'property'
    };
  }

  function initials(name) {
    return (String(name || 'O').trim().split(/\s+/).map(p => p[0]).join('').substring(0, 2) || 'O').toUpperCase();
  }

  // =========================================================================
  // ROUTING & SIDEBAR NAVIGATION
  // =========================================================================
  window.navigatePgRoute = function (routeKey, skipHashUpdate) {
    const key = PG_ROUTES[routeKey] ? routeKey : 'dashboard';
    svc().state.activeRoute = key;

    // Update active sidebar buttons
    document.querySelectorAll('#pgDashboardView .pg-submenu-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.pgRoute === key);
    });
    document.querySelectorAll('#pgDashboardView .pg-nav-btn[data-pg-route]').forEach(btn => {
      btn.classList.toggle('pg-nav-active', btn.dataset.pgRoute === key);
    });

    const pgGroupBtn = document.getElementById('pgSidebarGroupBtn');
    const isGroupRoute = ['dashboard', 'add-property', 'rooms', 'tenants', 'bed-transfer', 'billing', 'reports', 'settings'].includes(key);
    if (pgGroupBtn) {
      pgGroupBtn.classList.toggle('pg-nav-group-active', isGroupRoute);
    }

    // Update active panel
    document.querySelectorAll('#pgDashboardView .pg-panel').forEach(panel => {
      panel.classList.toggle('active', panel.id === `pg-panel-${key}`);
    });

    const mobileTitle = document.getElementById('pgMobileActiveRoute');
    if (mobileTitle) mobileTitle.textContent = PG_ROUTES[key].title;

    if (!skipHashUpdate && window.location.hash !== PG_ROUTES[key].hash) {
      try {
        history.replaceState(null, '', PG_ROUTES[key].hash);
      } catch (_) {
        window.location.hash = PG_ROUTES[key].hash;
      }
    }

    togglePgSidebar(false);
    const pgMain = document.querySelector('#pgDashboardView .pg-main');
    if (pgMain) pgMain.scrollTop = 0;
    renderPgRoutePanel(key);
  };

  window.togglePgSidebar = function (forceState) {
    const sidebar = document.getElementById('pgSidebar');
    const backdrop = document.getElementById('pgSidebarBackdrop');
    if (!sidebar) return;
    const isOpen = sidebar.classList.contains('active');
    const shouldOpen = typeof forceState === 'boolean' ? forceState : !isOpen;
    sidebar.classList.toggle('active', shouldOpen);
    if (backdrop) backdrop.classList.toggle('active', shouldOpen);
  };

  window.togglePgSwitchSubmenu = function () {
    const submenu = document.getElementById('pgSwitchBusinessSubmenu');
    if (submenu) submenu.classList.toggle('open');
  };

  window.togglePgGroupMenu = function () {
    const sub = document.getElementById('pgGroupSubmenu');
    if (!sub) return;
    const hidden = sub.style.display === 'none';
    sub.style.display = hidden ? 'flex' : 'none';
  };

  window.togglePgHeaderDropdown = function (forceState) {
    const dd = document.getElementById('pgHeaderBusinessDropdown');
    if (!dd) return;
    const isOpen = dd.classList.contains('open');
    const next = typeof forceState === 'boolean' ? forceState : !isOpen;
    dd.classList.toggle('open', next);
  };

  // =========================================================================
  // MAIN PG DASHBOARD RENDERER
  // =========================================================================
  function renderPgDashboard() {
    const root = document.getElementById('pgDashboardView');
    if (!root) return;

    renderPgHeader();
    renderPgHeroBanner();
    renderPgStatsCards();
    renderPgRoomOverviewCard();
    renderPgSummaryDonut();
    renderPgRecentTenantsCard();
    if (typeof renderPgDashboardPendingPayments === 'function') renderPgDashboardPendingPayments();
    if (typeof renderPgDashboardBusinessInsights === 'function') renderPgDashboardBusinessInsights();
    renderPgRoutePanel(svc().state.activeRoute || 'dashboard');
  }
  window.renderPgDashboard = renderPgDashboard;

  function renderPgHeader() {
    const user = getCurrentUser();
    const cfg = getOwnerBusinessConfig();
    const pgState = svc().state;
    const activePg = pgState.activePgProperty;

    const ownerName = (user && (user.displayName || (user.email ? user.email.split('@')[0] : ''))) || 'PG Owner';
    const nameEl = document.getElementById('pgHeaderOwnerName');
    const avatarEl = document.getElementById('pgHeaderOwnerAvatar');
    const rolePillEl = document.getElementById('pgHeaderRolePill');

    if (nameEl) nameEl.textContent = ownerName;
    if (avatarEl) {
      if (user && user.photoURL) {
        avatarEl.innerHTML = `<img src="${esc(user.photoURL)}" alt="${esc(ownerName)}">`;
      } else {
        avatarEl.textContent = initials(ownerName);
      }
    }

    if (rolePillEl) {
      const hasBoth = cfg.businessTypes.includes('property') && cfg.businessTypes.includes('pg');
      rolePillEl.textContent = hasBoth ? 'Property & PG Owner ▾' : 'PG Owner ▾';
    }

    const currentSwitchLabel = document.getElementById('pgHeaderCurrentBusinessName');
    if (currentSwitchLabel) {
      currentSwitchLabel.textContent = activePg ? activePg.name : 'PG Management';
    }

    // Populate Header Business & PG Switcher Dropdown
    const dropdown = document.getElementById('pgHeaderBusinessDropdown');
    if (dropdown) {
      const pgItemsHtml = pgState.pgProperties.length > 0
        ? pgState.pgProperties.map(pg => {
            const isCurr = activePg && activePg.id === pg.id;
            return `
              <button type="button" class="pg-dropdown-option ${isCurr ? 'active' : ''}" onclick="handleSelectPgFromHeader('${esc(pg.id)}')">
                <div class="pg-dropdown-option-left">
                  <div class="pg-dropdown-icon pg-dropdown-icon--pg">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>
                  </div>
                  <div style="min-width:0;">
                    <div class="pg-dropdown-title">${esc(pg.name)}</div>
                    <div class="pg-dropdown-sub">PG Management • ${esc(pg.pgType || 'Co-living')}</div>
                  </div>
                </div>
                ${isCurr ? '<span style="color:#4F46E5;font-weight:800;">✓</span>' : ''}
              </button>
            `;
          }).join('')
        : `<div style="padding:8px 10px;font-size:0.8rem;color:#64748B;">No PG properties added yet</div>`;

      dropdown.innerHTML = `
        <div class="pg-dropdown-section-label">Switch Business Module</div>
        <button type="button" class="pg-dropdown-option" onclick="togglePgHeaderDropdown(false); switchOwnerBusiness('property')">
          <div class="pg-dropdown-option-left">
            <div class="pg-dropdown-icon pg-dropdown-icon--prop">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V9.5z"/></svg>
            </div>
            <div>
              <div class="pg-dropdown-title">My Property</div>
              <div class="pg-dropdown-sub">Property Management</div>
            </div>
          </div>
          <span style="font-size:0.75rem;color:#64748B;">Switch →</span>
        </button>
        <div class="pg-dropdown-section-label" style="margin-top:4px;border-top:1px solid #F1F5F9;padding-top:8px;">Your PG Properties (${pgState.pgProperties.length})</div>
        ${pgItemsHtml}
        <button type="button" class="pg-dropdown-option" style="margin-top:4px;border-top:1px solid #F1F5F9;padding-top:10px;color:#4F46E5;" onclick="togglePgHeaderDropdown(false); navigatePgRoute('add-property')">
          <div class="pg-dropdown-option-left">
            <div class="pg-dropdown-icon pg-dropdown-icon--pg">+</div>
            <div class="pg-dropdown-title" style="color:#4F46E5;">Add New PG Property</div>
          </div>
        </button>
      `;
    }

    // Update sidebar Switch Business submenu state
    const sbProp = document.getElementById('pgSwitchSubProperty');
    const sbPg = document.getElementById('pgSwitchSubPg');
    if (sbProp) sbProp.classList.remove('active');
    if (sbPg) sbPg.classList.add('active');
  }

  window.handleSelectPgFromHeader = function (pgId) {
    _pgRoomUiState.selectedRoomId = null;
    _pgRoomUiState.floorFilter = 'all';
    if (typeof _pgTenantUiState !== 'undefined') {
      _pgTenantUiState.mode = 'list';
      _pgTenantUiState.selectedTenantId = null;
      _pgTenantUiState.pgFilter = pgId || 'active';
      _pgTenantUiState.roomFilter = 'all';
    }
    if (typeof _pgBillingUiState !== 'undefined') {
      _pgBillingUiState.pgFilter = pgId || 'active';
    }
    if (typeof _pgReportUiState !== 'undefined' && _pgReportUiState.pgId !== 'all') {
      _pgReportUiState.pgId = pgId || 'all';
    }
    const switched = svc().switchActivePgProperty(pgId);
    togglePgHeaderDropdown(false);
    if (switched) {
      toast(`Switched active PG to ${switched.name}`, 'info');
    }
  };

  function renderPgHeroBanner() {
    const container = document.getElementById('pgHeroBannerContainer');
    if (!container) return;

    const activePg = svc().state.activePgProperty;
    if (!activePg) {
      container.innerHTML = `
        <div class="pg-hero-banner">
          <div class="pg-hero-left">
            <div class="pg-hero-icon-box">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>
            </div>
            <div>
              <div class="pg-hero-title">Welcome to Rentora PG Management</div>
              <div class="pg-hero-meta">Add your first PG property to manage rooms, beds, tenants, and occupancy.</div>
            </div>
          </div>
          <div class="pg-hero-actions">
            <button type="button" class="pg-hero-btn pg-hero-btn-solid" onclick="navigatePgRoute('add-property')">+ Add PG Property</button>
          </div>
        </div>
      `;
      return;
    }

    const stats = svc().computePgDashboardStats(activePg.id);
    const roomLabel = stats.totalRooms > 0 ? stats.totalRooms : (activePg.totalRooms || 0);
    const bedLabel = stats.totalBeds;

    container.innerHTML = `
      <div class="pg-hero-banner">
        <div class="pg-hero-left">
          <div class="pg-hero-icon-box">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>
          </div>
          <div>
            <div class="pg-hero-title">${esc(activePg.name)}</div>
            <div class="pg-hero-meta">
              <span>${roomLabel} Room${roomLabel === 1 ? '' : 's'} • ${bedLabel} Bed${bedLabel === 1 ? '' : 's'}</span>
              <span class="pg-hero-pill">${esc(activePg.pgType || 'Co-living')}</span>
              <span class="pg-hero-pill">${esc(activePg.foodAvailability || 'With Food')}</span>
            </div>
          </div>
        </div>
        <div class="pg-hero-actions">
          <button type="button" class="pg-hero-btn" onclick="openViewPgPropertyModal('${esc(activePg.id)}')">
            View Details →
          </button>
        </div>
      </div>
    `;
  }

  function renderPgStatsCards() {
    const activePg = svc().state.activePgProperty;
    const stats = svc().computePgDashboardStats(activePg ? activePg.id : null);

    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    set('pgStatTotalRooms', stats.totalRooms);
    set('pgStatTotalBeds', stats.totalBeds);
    set('pgStatOccupiedBeds', stats.occupiedBeds);
    set('pgStatVacantBeds', stats.vacantBeds);
    set('pgStatExpectedIncome', svc().formatCompactINR(stats.expectedMonthlyIncome));

    // Phase 3 KPI metrics (Security Deposits are kept strictly separate from rent)
    set('pgStatTotalTenants', stats.totalTenants != null ? stats.totalTenants : 0);
    set('pgStatAdvanceReceived', svc().formatCompactINR(stats.advanceRentReceived || 0));
    set('pgStatOutstandingAdvance', svc().formatCompactINR(stats.outstandingAdvanceAmount || 0));
    set('pgStatDepositsHeld', svc().formatCompactINR(stats.totalSecurityDepositsHeld || 0));
  }

  function renderPgRoomOverviewCard() {
    const tbody = document.getElementById('pgRoomOverviewBody');
    if (!tbody) return;

    const activePg = svc().state.activePgProperty;
    if (!activePg) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:28px;color:#64748B;">Add a PG property to view its room overview.</td></tr>`;
      return;
    }

    const rooms = svc().computePgRoomOverview(activePg.id);
    if (rooms.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align:center;padding:28px;color:#64748B;">
            No rooms recorded in <strong>${esc(activePg.name)}</strong> yet.
            <div style="margin-top:8px;">
              <button type="button" class="pg-view-btn" onclick="navigatePgRoute('rooms')">Open Rooms &amp; Beds (Phase 2)</button>
            </div>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = rooms.slice(0, 6).map(r => `
      <tr>
        <td style="font-weight:700;color:#0F172A;">${esc(r.roomNumber)}</td>
        <td>${esc(r.sharingType)}</td>
        <td>${r.totalBeds}</td>
        <td style="color:#059669;font-weight:700;">${r.occupiedBeds}</td>
        <td style="color:#D97706;font-weight:700;">${r.vacantBeds}</td>
        <td>
          <button type="button" class="pg-view-btn" onclick="openPgRoomOverviewModal('${esc(r.id)}')">View</button>
        </td>
      </tr>
    `).join('');
  }

  function renderPgSummaryDonut() {
    const activePg = svc().state.activePgProperty;
    const stats = svc().computePgDashboardStats(activePg ? activePg.id : null);

    const pctEl = document.getElementById('pgDonutPercent');
    const occEl = document.getElementById('pgLegendOccupiedCount');
    const vacEl = document.getElementById('pgLegendVacantCount');
    const occArc = document.getElementById('pgDonutOccupiedArc');
    const vacArc = document.getElementById('pgDonutVacantArc');

    if (pctEl) pctEl.textContent = `${stats.occupancyPercent}%`;
    if (occEl) occEl.textContent = `(${stats.occupiedBeds} Bed${stats.occupiedBeds === 1 ? '' : 's'})`;
    if (vacEl) vacEl.textContent = `(${stats.vacantBeds} Bed${stats.vacantBeds === 1 ? '' : 's'})`;

    // Circle circumference for r=58 -> 2 * PI * 58 ≈ 364.42
    const circ = 2 * Math.PI * 58;
    if (occArc && vacArc) {
      if (stats.totalBeds === 0) {
        occArc.setAttribute('stroke-dasharray', `0 ${circ}`);
        vacArc.setAttribute('stroke-dasharray', `0 ${circ}`);
      } else {
        const occLen = (stats.occupiedBeds / stats.totalBeds) * circ;
        const vacLen = (stats.vacantBeds / stats.totalBeds) * circ;
        occArc.setAttribute('stroke-dasharray', `${occLen} ${circ}`);
        occArc.setAttribute('stroke-dashoffset', '0');
        vacArc.setAttribute('stroke-dasharray', `${vacLen} ${circ}`);
        vacArc.setAttribute('stroke-dashoffset', String(-occLen));
      }
    }

    // Sharing Type Distribution (Phase 2 Integration)
    const distBox = document.getElementById('pgSharingDistContainer');
    if (distBox && typeof svc().computeSharingDistribution === 'function') {
      const dist = svc().computeSharingDistribution(activePg ? activePg.id : null);
      distBox.innerHTML = `
        <div class="pg-sharing-dist-title">Sharing Type Distribution</div>
        <div class="pg-sharing-dist-row">
          <div class="pg-sharing-chip"><div class="pg-sharing-chip-val">${dist.Single}</div><div class="pg-sharing-chip-lbl">Single</div></div>
          <div class="pg-sharing-chip"><div class="pg-sharing-chip-val">${dist.Double}</div><div class="pg-sharing-chip-lbl">Double</div></div>
          <div class="pg-sharing-chip"><div class="pg-sharing-chip-val">${dist.Triple}</div><div class="pg-sharing-chip-lbl">Triple</div></div>
          <div class="pg-sharing-chip"><div class="pg-sharing-chip-val">${dist.Custom}</div><div class="pg-sharing-chip-lbl">Custom</div></div>
        </div>
      `;
    }
  }

  function renderPgRecentTenantsCard() {
    const container = document.getElementById('pgRecentTenantsList');
    if (!container) return;

    const activePg = svc().state.activePgProperty;
    if (!activePg) {
      container.innerHTML = `<div class="pg-empty-box">Select or add a PG property to view recent tenants.</div>`;
      return;
    }

    const tenants = svc().getRecentPgTenants(activePg.id, 5);
    if (tenants.length === 0) {
      container.innerHTML = `
        <div class="pg-empty-box">
          No PG tenants added in <strong>${esc(activePg.name)}</strong> yet.
        </div>
      `;
      return;
    }

    const avatarThemes = ['pg-avatar-indigo', 'pg-avatar-rose', 'pg-avatar-sky', 'pg-avatar-emerald'];
    container.innerHTML = tenants.map((t, idx) => {
      const status = String(t.advancePaymentStatus || t.paymentStatus || 'unpaid').toLowerCase();
      const statusClass = status === 'paid' ? 'pg-status-paid'
        : status === 'partial' ? 'pg-status-partial'
        : status === 'unpaid' ? 'pg-status-unpaid'
        : 'pg-status-pending';
      const rent = Number(t.applicableMonthlyRent ?? t.monthlyRent ?? t.rent ?? 0);
      const foodLabel = t.foodPreference ? ` • ${t.foodPreference}` : '';

      return `
        <div class="pg-tenant-row" style="cursor:pointer;" onclick="openPgTenantProfile('${esc(t.id)}')">
          <div class="pg-tenant-left">
            <div class="pg-tenant-avatar ${avatarThemes[idx % avatarThemes.length]}">${esc(initials(t.name))}</div>
            <div style="min-width:0;">
              <div class="pg-tenant-name">${esc(t.name)}</div>
              <div class="pg-tenant-sub">Room ${esc(t.roomNumber || '—')} • ${esc(t.bedNumber || 'Bed —')}${esc(foodLabel)}</div>
            </div>
          </div>
          <div class="pg-tenant-right">
            <span class="pg-status-badge ${statusClass}">${esc(status)}</span>
            <div class="pg-tenant-rent">₹${rent.toLocaleString('en-IN')}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  // =========================================================================
  // ROUTE-SPECIFIC PANELS (ADD PG, SETTINGS, PROFILE, PLACEHOLDERS)
  // =========================================================================
  function renderPgRoutePanel(routeKey) {
    if (routeKey === 'add-property') {
      renderPgPropertiesManager();
    } else if (routeKey === 'settings') {
      populatePgSettingsForm();
    } else if (routeKey === 'profile') {
      renderPgProfilePanel();
    } else if (routeKey === 'tenants') {
      renderPgTenantsPanel();
    } else if (routeKey === 'billing') {
      renderPgBillingPanel();
    } else if (routeKey === 'reports') {
      renderPgReportsPanel();
    } else if (routeKey === 'rooms') {
      renderPgRoomsManagementPanel();
    } else if (routeKey === 'bed-transfer') {
      renderPgBedTransferPanel();
    }
  }

  function renderPgPropertiesManager() {
    populatePgPropertyEditorIfReady();
    const grid = document.getElementById('pgPropertiesListGrid');
    if (!grid) return;

    const list = svc().state.pgProperties;
    const active = svc().state.activePgProperty;

    if (list.length === 0) {
      grid.innerHTML = `<div class="pg-empty-box" style="grid-column:1/-1;">No PG properties created yet. Use the form above to add your first PG property (e.g. Shree Krishna PG).</div>`;
      return;
    }

    grid.innerHTML = list.map(pg => {
      const stats = svc().computePgDashboardStats(pg.id);
      const isAct = active && active.id === pg.id;
      return `
        <div class="pg-property-card ${isAct ? 'active' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
            <div>
              <div style="font-family:var(--font-heading);font-weight:800;font-size:1.05rem;color:#0F172A;">${esc(pg.name)}</div>
              <div style="font-size:0.8rem;color:#64748B;margin-top:2px;">${esc(pg.address)}</div>
            </div>
            <span style="padding:3px 10px;border-radius:999px;font-size:0.74rem;font-weight:700;background:#EEF2FF;color:#4F46E5;">${esc(pg.pgType || 'Co-living')}</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:10px;background:#F8FAFC;border-radius:10px;font-size:0.78rem;">
            <div><div style="color:#64748B;">Floors</div><strong style="color:#0F172A;">${pg.totalFloors || 1}</strong></div>
            <div><div style="color:#64748B;">Rooms</div><strong style="color:#0F172A;">${stats.totalRooms || pg.totalRooms || 0}</strong></div>
            <div><div style="color:#64748B;">Food</div><strong style="color:#0F172A;">${esc(pg.foodAvailability || 'With Food')}</strong></div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="pg-btn ${isAct ? 'pg-btn-primary' : 'pg-btn-secondary'}" style="flex:1;" onclick="svcSwitchPgAndDashboard('${esc(pg.id)}')">
              ${isAct ? '✓ Active PG' : 'Open Dashboard'}
            </button>
            <button type="button" class="pg-btn pg-btn-secondary" onclick="openEditPgPropertyModal('${esc(pg.id)}')">Edit</button>
            <button type="button" class="pg-btn pg-btn-danger" onclick="handleDeletePgProperty('${esc(pg.id)}')">Delete</button>
          </div>
        </div>
      `;
    }).join('');
  }

  window.svcSwitchPgAndDashboard = function (pgId) {
    _pgRoomUiState.selectedRoomId = null;
    _pgRoomUiState.floorFilter = 'all';
    const pg = svc().switchActivePgProperty(pgId);
    if (pg) {
      toast(`Switched to ${pg.name}`, 'info');
      window.navigatePgRoute('dashboard');
    }
  };

  // =========================================================================
  // FOOD-WISE & UNLIMITED SHARING CONFIGURATION EDITOR (ADD PG & EDIT PG)
  // =========================================================================
  const _pgSharingConfigDrafts = {
    add: [
      { id: 'single', sharingName: 'Single', bedCount: 1, withFoodRent: 9000, withoutFoodRent: 7000 },
      { id: 'double', sharingName: 'Double', bedCount: 2, withFoodRent: 7500, withoutFoodRent: 6000 },
      { id: 'triple', sharingName: 'Triple', bedCount: 3, withFoodRent: 6500, withoutFoodRent: 5000 },
      { id: 'share_4', sharingName: '4 Sharing', bedCount: 4, withFoodRent: 5500, withoutFoodRent: 4200 },
      { id: 'share_5', sharingName: '5 Sharing', bedCount: 5, withFoodRent: 5000, withoutFoodRent: 3800 }
    ],
    edit: []
  };

  function readSharingDraftRowsFromDom(mode) {
    const container = document.getElementById(mode === 'edit' ? 'pgEditSharingConfigEditor' : 'pgAddSharingConfigEditor');
    if (!container || typeof container.querySelectorAll !== 'function') return _pgSharingConfigDrafts[mode] || [];
    const rows = Array.from(container.querySelectorAll('.pg-sharing-config-row'));
    if (rows.length === 0) return _pgSharingConfigDrafts[mode] || [];
    const parsed = rows.map((row, idx) => {
      const id = row.dataset.cfgId || '';
      const sharingName = (row.querySelector('.pg-cfg-name')?.value || '').trim();
      const bedCount = parseInt(row.querySelector('.pg-cfg-beds')?.value || '1', 10) || 1;
      const withFoodRent = Number(row.querySelector('.pg-cfg-with-food')?.value ?? 0);
      const withoutFoodRent = Number(row.querySelector('.pg-cfg-without-food')?.value ?? 0);
      return { id: id || `custom_${bedCount}_${idx + 1}`, sharingName, bedCount, withFoodRent, withoutFoodRent };
    });
    _pgSharingConfigDrafts[mode] = parsed;
    return parsed;
  }

  window.renderPgSharingConfigEditor = function (mode) {
    const containerId = mode === 'edit' ? 'pgEditSharingConfigEditor' : 'pgAddSharingConfigEditor';
    const foodEl = document.getElementById(mode === 'edit' ? 'editPgFood' : 'pgInputFood');
    const container = document.getElementById(containerId);
    if (!container) return;

    const foodAvail = foodEl ? foodEl.value : 'Both';
    const allowWithFood = foodAvail === 'With Food' || foodAvail === 'Both';
    const allowWithoutFood = foodAvail === 'Without Food' || foodAvail === 'Both';
    const rows = _pgSharingConfigDrafts[mode] || [];

    if (rows.length === 0) {
      container.innerHTML = `<div style="padding:10px;font-size:0.82rem;color:#64748B;">No sharing rates added yet. Click "+ Add Custom Sharing" to configure bed counts &amp; rents.</div>`;
      return;
    }

    container.innerHTML = `
      <div class="pg-sharing-config-table">
        <div class="pg-sharing-config-head">
          <span>Sharing Name</span>
          <span>Beds</span>
          <span>With Food (₹/mo)${allowWithFood ? ' *' : ' (Off)'}</span>
          <span>Without Food (₹/mo)${allowWithoutFood ? ' *' : ' (Off)'}</span>
          <span></span>
        </div>
        ${rows.map((row, idx) => `
          <div class="pg-sharing-config-row" data-cfg-id="${esc(row.id || '')}" data-row-idx="${idx}">
            <input type="text" class="form-control pg-cfg-name" placeholder="e.g. 6 Sharing" value="${esc(row.sharingName)}" required>
            <input type="number" class="form-control pg-cfg-beds" min="1" step="1" value="${esc(row.bedCount)}" required>
            <input type="number" class="form-control pg-cfg-with-food" min="0" step="1" value="${esc(row.withFoodRent)}" ${allowWithFood ? 'required' : 'disabled style="opacity:0.5;background:#F1F5F9;"'}>
            <input type="number" class="form-control pg-cfg-without-food" min="0" step="1" value="${esc(row.withoutFoodRent)}" ${allowWithoutFood ? 'required' : 'disabled style="opacity:0.5;background:#F1F5F9;"'}>
            <button type="button" class="pg-btn pg-btn-danger" style="padding:6px 10px;font-size:0.76rem;" onclick="removePgSharingConfigRow('${mode}', ${idx})">✕</button>
          </div>
        `).join('')}
      </div>
    `;
  };

  window.addPgSharingConfigRow = function (mode) {
    readSharingDraftRowsFromDom(mode);
    const list = _pgSharingConfigDrafts[mode] || [];
    const maxBeds = list.reduce((m, r) => Math.max(m, Number(r.bedCount) || 0), 0);
    const nextBeds = maxBeds + 1;
    list.push({
      id: `share_${nextBeds}_${Date.now().toString(36).slice(-4)}`,
      sharingName: `${nextBeds} Sharing`,
      bedCount: nextBeds,
      withFoodRent: 4500,
      withoutFoodRent: 3500
    });
    _pgSharingConfigDrafts[mode] = list;
    window.renderPgSharingConfigEditor(mode);
  };

  window.removePgSharingConfigRow = function (mode, idx) {
    readSharingDraftRowsFromDom(mode);
    const list = _pgSharingConfigDrafts[mode] || [];
    const target = list[idx];
    if (mode === 'edit' && target) {
      const pgId = document.getElementById('editPgId')?.value;
      const activeTenants = (svc().state.pgTenants || []).filter(t => t.pgId === pgId && (t.status === 'active' || !t.status));
      const rooms = (svc().state.pgRooms || []).filter(r => r.pgId === pgId);
      const beds = (svc().state.pgBeds || []).filter(b => b.pgId === pgId);
      const usedByTenant = activeTenants.find(t =>
        (t.sharingConfigId && t.sharingConfigId === target.id) ||
        String(t.sharingType || '').trim().toLowerCase() === String(target.sharingName || '').trim().toLowerCase()
      );
      if (usedByTenant) {
        toast(`Cannot remove "${target.sharingName}" — allocated to active tenant ${usedByTenant.name}.`, 'error');
        return;
      }
      const usedByOccupiedRoom = rooms.find(r => {
        const match = (r.sharingConfigId && r.sharingConfigId === target.id) ||
          String(r.sharingName || r.sharingType || '').trim().toLowerCase() === String(target.sharingName || '').trim().toLowerCase();
        return match && beds.some(b => b.roomId === r.id && (b.status === 'occupied' || b.currentTenantId));
      });
      if (usedByOccupiedRoom) {
        toast(`Cannot remove "${target.sharingName}" — referenced by occupied Room ${usedByOccupiedRoom.roomNumber}.`, 'error');
        return;
      }
    }
    list.splice(idx, 1);
    _pgSharingConfigDrafts[mode] = list;
    window.renderPgSharingConfigEditor(mode);
  };

  function populatePgPropertyEditorIfReady() {
    const addBox = document.getElementById('pgAddSharingConfigEditor');
    if (addBox && !addBox.innerHTML) {
      window.renderPgSharingConfigEditor('add');
    }
  }

  window.handleAddPgPropertySubmit = async function (e) {
    e.preventDefault();
    const btn = document.getElementById('pgAddSubmitBtn');
    if (btn) { btn.disabled = true; btn.textContent = 'Saving PG...'; }

    try {
      const sharingConfigs = readSharingDraftRowsFromDom('add');
      const created = await svc().createPgProperty({
        name: document.getElementById('pgInputName').value,
        address: document.getElementById('pgInputAddress').value,
        pgType: document.getElementById('pgInputType').value,
        totalFloors: document.getElementById('pgInputFloors').value,
        totalRooms: document.getElementById('pgInputRooms').value,
        foodAvailability: document.getElementById('pgInputFood').value,
        sharingConfigs
      });
      document.getElementById('formAddPgProperty').reset();
      document.getElementById('pgInputFood').value = 'Both';
      window.renderPgSharingConfigEditor('add');
      toast(`PG Property "${created.name}" created!`, 'success');
      renderPgPropertiesManager();
    } catch (err) {
      toast(err.message || 'Failed to add PG property', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '+ Create PG Property'; }
    }
  };

  window.openViewPgPropertyModal = function (pgId) {
    const pg = svc().state.pgProperties.find(p => p.id === pgId);
    if (!pg) return;
    const stats = svc().computePgDashboardStats(pg.id);
    const cfgs = typeof svc().getPgSharingConfigs === 'function' ? svc().getPgSharingConfigs(pg) : [];
    const body = document.getElementById('modalPgPropertyBody');
    if (body) {
      body.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:14px;">
          <div style="padding:14px;border-radius:12px;background:var(--bg-surface-elevated);border:1px solid var(--border-subtle);">
            <div style="font-size:1.15rem;font-weight:800;">${esc(pg.name)}</div>
            <div style="font-size:0.86rem;color:var(--text-secondary);margin-top:4px;">${esc(pg.address)}</div>
          </div>
          <div class="detail-grid-2">
            <div class="detail-field-box"><span class="detail-field-label">PG Type</span><span class="detail-field-value">${esc(pg.pgType)}</span></div>
            <div class="detail-field-box"><span class="detail-field-label">Food Availability</span><span class="detail-field-value">${esc(pg.foodAvailability)}</span></div>
            <div class="detail-field-box"><span class="detail-field-label">Floors</span><span class="detail-field-value">${pg.totalFloors}</span></div>
            <div class="detail-field-box"><span class="detail-field-label">Configured / Active Rooms</span><span class="detail-field-value">${pg.totalRooms} configured • ${stats.totalRooms} active</span></div>
            <div class="detail-field-box"><span class="detail-field-label">Beds (Occupied / Total)</span><span class="detail-field-value">${stats.occupiedBeds} / ${stats.totalBeds} (${stats.occupancyPercent}%)</span></div>
            <div class="detail-field-box"><span class="detail-field-label">Expected Monthly Income</span><span class="detail-field-value">₹${stats.expectedMonthlyIncome.toLocaleString('en-IN')}</span></div>
          </div>
          ${cfgs.length > 0 ? `
            <div style="border-top:1px solid var(--border-subtle);padding-top:10px;">
              <div style="font-size:0.8rem;font-weight:700;margin-bottom:6px;">Configured Food-Wise Sharing Rates (v${pg.rentConfigVersion || 1})</div>
              <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:8px;">
                ${cfgs.map(c => `
                  <div class="detail-field-box">
                    <span class="detail-field-label">${esc(c.sharingName)} (${c.bedCount} Beds)</span>
                    <span class="detail-field-value" style="font-size:0.82rem;">With Food: ₹${Number(c.withFoodRent || 0).toLocaleString('en-IN')} • Without: ₹${Number(c.withoutFoodRent || 0).toLocaleString('en-IN')}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      `;
    }
    const editBtn = document.getElementById('modalPgPropertyEditTrigger');
    if (editBtn) {
      editBtn.onclick = function () {
        if (typeof window.closeModal === 'function') window.closeModal('modalViewPgProperty');
        openEditPgPropertyModal(pg.id);
      };
    }
    if (typeof window.openModal === 'function') window.openModal('modalViewPgProperty');
  };

  window.openEditPgPropertyModal = function (pgId) {
    const pg = svc().state.pgProperties.find(p => p.id === pgId);
    if (!pg) return;
    document.getElementById('editPgId').value = pg.id;
    document.getElementById('editPgName').value = pg.name || '';
    document.getElementById('editPgAddress').value = pg.address || '';
    document.getElementById('editPgType').value = pg.pgType || 'Co-living';
    document.getElementById('editPgFloors').value = pg.totalFloors || 1;
    document.getElementById('editPgRooms').value = pg.totalRooms || 1;
    document.getElementById('editPgFood').value = svc().normalizeFoodAvailability ? svc().normalizeFoodAvailability(pg.foodAvailability) : (pg.foodAvailability || 'With Food');
    const cfgs = typeof svc().getPgSharingConfigs === 'function' ? svc().getPgSharingConfigs(pg) : [];
    _pgSharingConfigDrafts.edit = cfgs.map(c => ({ ...c }));
    window.renderPgSharingConfigEditor('edit');
    if (typeof window.openModal === 'function') window.openModal('modalEditPgProperty');
  };

  window.handleEditPgPropertySubmit = async function (e) {
    e.preventDefault();
    const pgId = document.getElementById('editPgId').value;
    const btn = document.getElementById('editPgSubmitBtn');
    if (btn) { btn.disabled = true; btn.textContent = 'Saving...'; }

    try {
      const sharingConfigs = readSharingDraftRowsFromDom('edit');
      const updated = await svc().updatePgProperty(pgId, {
        name: document.getElementById('editPgName').value,
        address: document.getElementById('editPgAddress').value,
        pgType: document.getElementById('editPgType').value,
        totalFloors: document.getElementById('editPgFloors').value,
        totalRooms: document.getElementById('editPgRooms').value,
        foodAvailability: document.getElementById('editPgFood').value,
        sharingConfigs
      });
      if (typeof window.closeModal === 'function') window.closeModal('modalEditPgProperty');
      toast(`Updated "${updated.name}" (Config v${updated.rentConfigVersion || 1})`, 'success');
    } catch (err) {
      toast(err.message || 'Failed to update PG property', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Save Changes'; }
    }
  };

  window.handleDeletePgProperty = async function (pgId) {
    const pg = svc().state.pgProperties.find(p => p.id === pgId);
    if (!pg) return;
    if (!confirm(`Delete PG property "${pg.name}"? This archives the PG property.`)) return;
    try {
      await svc().deletePgProperty(pgId);
      toast(`Removed "${pg.name}"`, 'info');
    } catch (err) {
      toast(err.message || 'Failed to delete PG property', 'error');
    }
  };

  // =========================================================================
  // PHASE 2: COMPLETE ROOM & BED MANAGEMENT UI
  // =========================================================================
  const _pgRoomUiState = {
    selectedRoomId: null,
    floorFilter: 'all',
    sharingFilter: 'all'
  };

  function populateFloorSuggestions(activePg) {
    const dl = document.getElementById('pgFloorSuggestions');
    if (!dl) return;
    const totalFloors = Math.max(1, parseInt(activePg && activePg.totalFloors, 10) || 3);
    const ord = (n) => {
      if (n === 1) return '1st Floor';
      if (n === 2) return '2nd Floor';
      if (n === 3) return '3rd Floor';
      return `${n}th Floor`;
    };
    const opts = ['<option value="Ground Floor">'];
    for (let i = 1; i <= totalFloors; i++) {
      opts.push(`<option value="${ord(i)}">`);
    }
    dl.innerHTML = opts.join('');
  }

  window.openPgRoomOverviewModal = function (roomId) {
    const activePg = svc().state.activePgProperty;
    if (!activePg) return;
    const rooms = svc().computePgRoomOverview(activePg.id);
    const room = rooms.find(r => r.id === roomId);
    if (!room) return;

    const body = document.getElementById('modalPgRoomOverviewBody');
    if (body) {
      const bedsHtml = room.beds.length > 0
        ? room.beds.map(b => {
            const st = b.status === 'occupied' ? 'occupied' : (b.status === 'inactive' ? 'inactive' : 'vacant');
            const badgeStyle = st === 'occupied'
              ? 'background:#DCFCE7;color:#15803D;'
              : st === 'inactive'
                ? 'background:#E2E8F0;color:#475569;'
                : 'background:#FFEDD5;color:#C2410C;';
            return `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-radius:8px;background:var(--bg-surface-elevated);border:1px solid var(--border-subtle);">
                <div>
                  <strong>${esc(b.bedNumber)}</strong>
                  <div style="font-size:0.78rem;color:var(--text-secondary);">${b.currentTenantName ? `Tenant: ${esc(b.currentTenantName)}` : (st === 'inactive' ? 'Inactive bed' : 'Available for allocation')}</div>
                </div>
                <div style="text-align:right;">
                  <span class="unit-badge" style="${badgeStyle}">${esc(st)}</span>
                  <div style="font-size:0.78rem;font-weight:700;margin-top:2px;">₹${Number(b.monthlyRent || 0).toLocaleString('en-IN')}</div>
                </div>
              </div>
            `;
          }).join('')
        : `<div style="font-size:0.84rem;color:var(--text-secondary);">No beds added to this room yet. Click "Manage Beds" to add beds.</div>`;

      body.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:14px;">
          <div class="detail-grid-2">
            <div class="detail-field-box"><span class="detail-field-label">Room Number</span><span class="detail-field-value">Room ${esc(room.roomNumber)}</span></div>
            <div class="detail-field-box"><span class="detail-field-label">Sharing Type</span><span class="detail-field-value">${esc(room.sharingType)}</span></div>
            <div class="detail-field-box"><span class="detail-field-label">Occupancy</span><span class="detail-field-value">${room.occupiedBeds} Occupied / ${room.vacantBeds} Vacant (${room.totalBeds} Total)</span></div>
            <div class="detail-field-box"><span class="detail-field-label">Floor &amp; Rent/Bed</span><span class="detail-field-value">${esc(room.floor)} • ₹${room.defaultBedRent.toLocaleString('en-IN')}</span></div>
          </div>
          <div>
            <div style="font-size:0.82rem;font-weight:700;margin-bottom:8px;color:var(--text-secondary);">Individual Bed Status</div>
            <div style="display:flex;flex-direction:column;gap:8px;">${bedsHtml}</div>
          </div>
        </div>
      `;
    }

    const manageBtn = document.getElementById('modalPgRoomManageBtn');
    if (manageBtn) {
      manageBtn.onclick = function () {
        if (typeof window.closeModal === 'function') window.closeModal('modalPgRoomOverview');
        _pgRoomUiState.selectedRoomId = room.id;
        window.navigatePgRoute('rooms');
      };
    }

    if (typeof window.openModal === 'function') window.openModal('modalPgRoomOverview');
  };

  window.openPgRoomDetailView = function (roomId) {
    _pgRoomUiState.selectedRoomId = roomId;
    renderPgRoomsManagementPanel();
  };

  window.closePgRoomDetailView = function () {
    _pgRoomUiState.selectedRoomId = null;
    renderPgRoomsManagementPanel();
  };

  window.setPgRoomFloorFilter = function (floor) {
    _pgRoomUiState.floorFilter = floor;
    renderPgRoomsManagementPanel();
  };

  window.setPgRoomSharingFilter = function (sharing) {
    _pgRoomUiState.sharingFilter = sharing;
    renderPgRoomsManagementPanel();
  };

  function renderPgRoomsManagementPanel() {
    const container = document.getElementById('pgRoomsWorkspace');
    if (!container) return;

    const activePg = svc().state.activePgProperty;
    if (!activePg) {
      container.innerHTML = `
        <div class="pg-placeholder-card">
          <div class="pg-placeholder-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>
          </div>
          <h2 style="font-family:var(--font-heading);font-size:1.25rem;font-weight:800;">No Active PG Property Selected</h2>
          <p style="max-width:480px;font-size:0.9rem;color:#64748B;">Please add or select a PG property first before managing rooms and beds.</p>
          <button type="button" class="pg-btn pg-btn-primary" onclick="navigatePgRoute('add-property')">+ Add PG Property</button>
        </div>
      `;
      return;
    }

    const allRooms = svc().computePgRoomOverview(activePg.id);
    const stats = svc().computePgDashboardStats(activePg.id);
    const dupGroups = typeof svc().detectDuplicatePgRooms === 'function' ? svc().detectDuplicatePgRooms(activePg.id) : [];

    // Check if detailed view is open for a valid room in the active PG
    if (_pgRoomUiState.selectedRoomId) {
      const selectedRoom = allRooms.find(r => r.id === _pgRoomUiState.selectedRoomId);
      if (selectedRoom) {
        renderPgDetailedRoomView(container, activePg, selectedRoom);
        return;
      }
      _pgRoomUiState.selectedRoomId = null;
    }

    const floors = Array.from(new Set(allRooms.map(r => r.floor || '1st Floor')));
    if (_pgRoomUiState.floorFilter !== 'all' && !floors.includes(_pgRoomUiState.floorFilter)) {
      _pgRoomUiState.floorFilter = 'all';
    }

    const filteredRooms = allRooms.filter(r => {
      const floorMatch = _pgRoomUiState.floorFilter === 'all' || r.floor === _pgRoomUiState.floorFilter;
      const sharingMatch = _pgRoomUiState.sharingFilter === 'all' || r.rawSharingType === _pgRoomUiState.sharingFilter;
      return floorMatch && sharingMatch;
    });

    const floorPillsHtml = [
      `<button type="button" class="pg-filter-pill ${_pgRoomUiState.floorFilter === 'all' ? 'active' : ''}" onclick="setPgRoomFloorFilter('all')">All Floors (${allRooms.length})</button>`,
      ...floors.map(f => `<button type="button" class="pg-filter-pill ${_pgRoomUiState.floorFilter === f ? 'active' : ''}" onclick="setPgRoomFloorFilter('${esc(f)}')">${esc(f)}</button>`)
    ].join('');

    const sharingPillsHtml = ['all', 'Single', 'Double', 'Triple', 'Custom'].map(s => `
      <button type="button" class="pg-filter-pill ${_pgRoomUiState.sharingFilter === s ? 'active' : ''}" onclick="setPgRoomSharingFilter('${s}')">${s === 'all' ? 'All Sharing' : s}</button>
    `).join('');

    const roomsGridHtml = filteredRooms.length === 0
      ? `
        <div class="pg-empty-box" style="grid-column:1/-1;padding:36px 20px;">
          <div style="font-weight:700;font-size:1rem;color:#0F172A;margin-bottom:6px;">
            ${allRooms.length === 0 ? `No Rooms Added in ${esc(activePg.name)} Yet` : 'No rooms match the selected filter'}
          </div>
          <div style="margin-bottom:14px;">
            ${allRooms.length === 0
              ? 'Create rooms with Single, Double, Triple, or Custom Sharing to automatically generate trackable individual beds.'
              : 'Try resetting your floor or sharing type filter.'}
          </div>
          ${allRooms.length === 0
            ? `<button type="button" class="pg-btn pg-btn-primary" onclick="openPgAddRoomModal()">+ Add First Room</button>`
            : `<button type="button" class="pg-btn pg-btn-secondary" onclick="setPgRoomFloorFilter('all'); setPgRoomSharingFilter('all');">Reset Filters</button>`}
        </div>
      `
      : filteredRooms.map(room => {
          const isInactive = room.status === 'inactive';
          const bedChips = room.beds.length > 0
            ? room.beds.map(b => {
                const st = b.status === 'occupied' ? 'occupied' : (b.status === 'inactive' ? 'inactive' : 'vacant');
                const cls = st === 'occupied' ? 'pg-bed-occupied' : (st === 'inactive' ? 'pg-bed-inactive' : 'pg-bed-vacant');
                const label = st === 'occupied' ? 'Occupied' : (st === 'inactive' ? 'Inactive' : 'Vacant');
                return `<span class="pg-mini-bed-chip ${cls}"><span class="pg-bed-dot"></span>${esc(b.bedNumber)} • ${label}</span>`;
              }).join('')
            : `<span style="font-size:0.78rem;color:#64748B;">No individual beds yet — click View Beds to add</span>`;

          return `
            <article class="pg-room-card ${isInactive ? 'is-inactive' : ''}" onclick="openPgRoomDetailView('${esc(room.id)}')">
              <div class="pg-room-card-head">
                <div>
                  <div class="pg-room-title">Room ${esc(room.roomNumber)}</div>
                  <div class="pg-room-sub">${esc(room.floor)} • ₹${room.defaultBedRent.toLocaleString('en-IN')}/bed</div>
                </div>
                <div class="pg-room-badges">
                  <span class="pg-badge-sharing">${esc(room.sharingType)}</span>
                  <span class="${isInactive ? 'pg-badge-status-inactive' : 'pg-badge-status-active'}">${isInactive ? 'Inactive' : 'Active'}</span>
                </div>
              </div>

              <div class="pg-room-meta-grid">
                <div class="pg-room-meta-item"><span>Total Beds</span><strong>${room.totalBeds}</strong></div>
                <div class="pg-room-meta-item"><span>Occupied</span><strong style="color:#059669;">${room.occupiedBeds}</strong></div>
                <div class="pg-room-meta-item"><span>Vacant</span><strong style="color:#D97706;">${room.vacantBeds}</strong></div>
                <div class="pg-room-meta-item"><span>Rent/Bed</span><strong>₹${room.defaultBedRent.toLocaleString('en-IN')}</strong></div>
              </div>

              <div class="pg-room-mini-beds">${bedChips}</div>

              <div class="pg-room-actions" onclick="event.stopPropagation();">
                <button type="button" class="pg-btn pg-btn-primary" style="flex:1;" onclick="openPgRoomDetailView('${esc(room.id)}')">View Beds (${room.totalBeds})</button>
                <button type="button" class="pg-btn pg-btn-secondary" onclick="openPgEditRoomModal('${esc(room.id)}')">Edit</button>
                <button type="button" class="pg-btn pg-btn-danger" onclick="handlePgDeleteRoom('${esc(room.id)}')">Delete</button>
              </div>
            </article>
          `;
        }).join('');

    container.innerHTML = `
      <div class="pg-card">
        <div class="pg-rooms-toolbar">
          <div>
            <h2 style="font-family:var(--font-heading);font-size:1.28rem;font-weight:800;color:#0F172A;margin:0;">
              Rooms &amp; Beds — ${esc(activePg.name)}
            </h2>
            <p style="font-size:0.84rem;color:#64748B;margin-top:3px;">
              Manage floors, sharing types (Single, Double, Triple, Custom), and individual beds. Click any room to manage its beds.
            </p>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="pg-btn pg-btn-secondary" onclick="navigatePgRoute('dashboard')">← Dashboard</button>
            <button type="button" id="pgBtnOpenAddRoom" class="pg-btn pg-btn-primary" onclick="openPgAddRoomModal()">+ Add Room</button>
          </div>
        </div>

        <div class="pg-rooms-summary-strip" style="margin-top:16px;">
          <div class="pg-kpi-card pg-kpi-indigo" style="padding:12px 14px;">
            <div><div class="pg-kpi-value" style="font-size:1.3rem;">${stats.totalRooms}</div><div class="pg-kpi-label">Total Rooms</div></div>
          </div>
          <div class="pg-kpi-card pg-kpi-purple" style="padding:12px 14px;">
            <div><div class="pg-kpi-value" style="font-size:1.3rem;">${stats.totalBeds}</div><div class="pg-kpi-label">Total Beds</div></div>
          </div>
          <div class="pg-kpi-card pg-kpi-green" style="padding:12px 14px;">
            <div><div class="pg-kpi-value" style="font-size:1.3rem;">${stats.occupiedBeds}</div><div class="pg-kpi-label">Occupied (Green)</div></div>
          </div>
          <div class="pg-kpi-card pg-kpi-orange" style="padding:12px 14px;">
            <div><div class="pg-kpi-value" style="font-size:1.3rem;">${stats.vacantBeds}</div><div class="pg-kpi-label">Vacant (Orange)</div></div>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-top:16px;padding-top:14px;border-top:1px solid #E6EAF2;">
          <div class="pg-rooms-filters">${floorPillsHtml}</div>
          <div class="pg-rooms-filters">${sharingPillsHtml}</div>
        </div>
      </div>

      ${dupGroups.length > 0 ? `
        <div id="pgDuplicateRoomsBanner" class="pg-card" style="background:#FFFBEB;border:1.5px solid #F59E0B;margin-top:14px;display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;">
          <div>
            <div style="font-weight:800;color:#92400E;font-size:0.95rem;">
              Duplicate Room Entry Detected (${dupGroups.length} group${dupGroups.length > 1 ? 's' : ''} on same PG &amp; floor)
            </div>
            <div style="font-size:0.82rem;color:#78350F;margin-top:3px;">
              ${dupGroups.map(g => `Room ${esc(g.roomNumber)} (${esc(g.floor)}) has ${g.allEntries.length} entries (${g.allEntries.map(e => `₹${Number(e.room.defaultBedRent || 0).toLocaleString('en-IN')}/bed`).join(' vs ')})`).join(' • ')}.
              Occupied beds, tenants, and billing records are preserved during safe merge.
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" id="pgBtnReviewDuplicateRooms" class="pg-btn pg-btn-primary" style="background:#D97706;border-color:#B45309;" onclick="openPgMergeDuplicatesModal('${esc(dupGroups[0].groupKey)}')">Review &amp; Merge Duplicates</button>
          </div>
        </div>
      ` : ''}

      <div class="pg-rooms-grid">${roomsGridHtml}</div>
    `;
  }

  function openPgDynamicModal(modalId, title, bodyHtml, footerHtml) {
    closePgDynamicModal(modalId);
    const overlay = document.createElement('div');
    overlay.id = modalId;
    overlay.className = 'modal-overlay active';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';
    overlay.innerHTML = `
      <div class="modal-card pg-dynamic-modal-card" data-theme="light" role="dialog" aria-modal="true" style="background:#FFFFFF;color:#0F172A;border-radius:16px;max-width:580px;width:100%;max-height:90vh;overflow-y:auto;box-shadow:0 24px 60px rgba(15,23,42,0.28);padding:22px;">
        <style>
          .pg-dynamic-modal-card .form-control { background:#FFFFFF !important; color:#0F172A !important; border:1.5px solid #CBD5E1 !important; }
          .pg-dynamic-modal-card .form-label { color:#334155 !important; font-weight:600; }
        </style>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px;border-bottom:1px solid #E2E8F0;padding-bottom:10px;">
          <h3 style="margin:0;font-size:1.08rem;font-weight:800;color:#0F172A;">${title}</h3>
          <button type="button" aria-label="Close modal" style="background:none;border:none;font-size:1.3rem;cursor:pointer;color:#64748B;" onclick="closePgDynamicModal('${esc(modalId)}')">×</button>
        </div>
        <div style="color:#0F172A;">${bodyHtml}</div>
        ${footerHtml ? `<div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;margin-top:18px;padding-top:12px;border-top:1px solid #E2E8F0;">${footerHtml}</div>` : ''}
      </div>
    `;
    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) closePgDynamicModal(modalId);
    });
    document.body.appendChild(overlay);
  }

  function closePgDynamicModal(modalId) {
    const existing = document.getElementById(modalId);
    if (existing) existing.remove();
  }
  window.closePgDynamicModal = closePgDynamicModal;

  window.openPgMergeDuplicatesModal = function (groupKey) {
    const activePg = svc().state.activePgProperty;
    if (!activePg || typeof svc().detectDuplicatePgRooms !== 'function') return;
    const groups = svc().detectDuplicatePgRooms(activePg.id);
    const grp = groups.find(g => g.groupKey === groupKey) || groups[0];
    if (!grp) {
      toast('No duplicate rooms found.', 'info');
      return;
    }

    const entriesHtml = grp.allEntries.map((entry, idx) => {
      const r = entry.room;
      const isCanon = r.id === grp.canonical.room.id;
      return `
        <label style="display:flex;align-items:flex-start;gap:10px;padding:12px;border-radius:10px;border:1.5px solid ${isCanon ? '#4F46E5' : '#E2E8F0'};background:${isCanon ? '#EEF2FF' : '#F8FAFC'};cursor:pointer;margin-bottom:10px;">
          <input type="radio" name="pgCanonicalRoomId" value="${esc(r.id)}" ${isCanon ? 'checked' : ''} style="margin-top:3px;">
          <div style="flex:1;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong style="color:#0F172A;">Room ${esc(r.roomNumber)} (${esc(r.floor || '1st Floor')}) — ₹${Number(r.defaultBedRent || 0).toLocaleString('en-IN')}/bed</strong>
              <span class="pg-status-badge ${isCanon ? 'pg-badge-indigo' : 'pg-status-partial'}">${isCanon ? 'Recommended Canonical' : `Entry #${idx + 1}`}</span>
            </div>
            <div style="font-size:0.78rem;color:#475569;margin-top:4px;">
              Beds: <strong>${entry.beds.length}</strong> (${entry.occupiedCount} occupied, ${entry.vacantCount} vacant) •
              Tenants: <strong>${entry.activeTenantsCount}</strong> •
              Bills: <strong>${entry.billsCount}</strong> •
              Payments: <strong>${entry.paymentsCount}</strong>
            </div>
            <div style="font-size:0.72rem;color:#64748B;font-family:monospace;margin-top:2px;">ID: ${esc(r.id)}</div>
          </div>
        </label>
      `;
    }).join('');

    openPgDynamicModal(
      'modalPgMergeDuplicates',
      `Resolve Duplicate Room ${esc(grp.roomNumber)} (${esc(grp.floor)})`,
      `
        <div class="pg-alert-banner pg-alert-info" style="margin-bottom:12px;font-size:0.82rem;">
          Select the canonical room record to keep. Any occupied beds, tenant allocations, bills, payments, and transfers linked to the duplicate entry will be safely migrated before removing only the redundant empty room shell.
        </div>
        <div id="pgMergeEntriesList">${entriesHtml}</div>
      `,
      `
        <button type="button" class="pg-btn pg-btn-secondary" onclick="closePgDynamicModal('modalPgMergeDuplicates')">Cancel</button>
        <button type="button" id="pgBtnConfirmMergeRoom" class="pg-btn pg-btn-primary" onclick="confirmMergePgDuplicateRoom('${esc(grp.groupKey)}')">Confirm Safe Merge</button>
      `
    );
  };

  window.confirmMergePgDuplicateRoom = async function (groupKey) {
    const activePg = svc().state.activePgProperty;
    if (!activePg) return;
    const selected = document.querySelector('input[name="pgCanonicalRoomId"]:checked');
    const canonicalRoomId = selected ? selected.value : undefined;
    const btn = document.getElementById('pgBtnConfirmMergeRoom');
    if (btn) { btn.disabled = true; btn.textContent = 'Merging Safely...'; }
    try {
      const res = await svc().mergeDuplicatePgRooms(activePg.id, { groupKey, canonicalRoomId });
      closePgDynamicModal('modalPgMergeDuplicates');
      toast(`Merged duplicate room cleanly (Removed ${res.removedRoomIds.length} duplicate entry, migrated ${res.migratedBedIds.length} referenced bed(s)).`, 'success');
    } catch (err) {
      toast(err.message || 'Failed to merge duplicate rooms', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Confirm Safe Merge'; }
    }
  };

  function renderPgDetailedRoomView(container, activePg, room) {
    const isInactive = room.status === 'inactive';
    const bedsHtml = room.beds.length === 0
      ? `
        <div class="pg-empty-box" style="grid-column:1/-1;padding:32px;">
          <div style="font-weight:700;color:#0F172A;margin-bottom:6px;">No beds inside Room ${esc(room.roomNumber)}</div>
          <p style="margin-bottom:12px;">Add individual beds to track rent and occupancy per bed.</p>
          <button type="button" class="pg-btn pg-btn-primary" onclick="openPgAddBedModal('${esc(room.id)}')">+ Add Bed</button>
        </div>
      `
      : room.beds.map(bed => {
          const st = bed.status === 'occupied' ? 'occupied' : (bed.status === 'inactive' ? 'inactive' : 'vacant');
          const chipCls = st === 'occupied' ? 'pg-bed-occupied' : (st === 'inactive' ? 'pg-bed-inactive' : 'pg-bed-vacant');
          const statusLabel = st === 'occupied' ? 'Occupied' : (st === 'inactive' ? 'Inactive' : 'Vacant');
          const tenantText = st === 'occupied'
            ? `<strong>Tenant:</strong> ${esc(bed.currentTenantName || 'Assigned Resident')}${bed.currentTenantId ? ` <span style="color:#64748B;">(${esc(bed.currentTenantId)})</span>` : ''}`
            : (st === 'inactive'
                ? '<span style="color:#64748B;">Inactive — Excluded from vacant bed availability</span>'
                : '<span style="color:#C2410C;">Vacant — Ready for allocation</span>');

          return `
            <div class="pg-bed-card status-${st}">
              <div class="pg-bed-card-head">
                <div class="pg-bed-title">${esc(bed.bedNumber)}</div>
                <span class="pg-mini-bed-chip ${chipCls}">
                  <span class="pg-bed-dot"></span>${statusLabel}
                </span>
              </div>
              <div class="pg-bed-rent">₹${Number(bed.monthlyRent || 0).toLocaleString('en-IN')}<span style="font-size:0.78rem;color:#64748B;font-weight:500;"> / month</span></div>
              <div class="pg-bed-tenant-box">${tenantText}</div>
              <div class="pg-bed-actions">
                ${st === 'vacant' ? `<button type="button" class="pg-btn pg-btn-primary" style="flex:1;" onclick="openPgTenantRegistrationFlow('${esc(bed.pgId)}', '${esc(bed.roomId)}', '${esc(bed.id)}')">Allocate Tenant</button>` : `<button type="button" class="pg-btn pg-btn-secondary" style="flex:1;" onclick="openPgBedDetailsModal('${esc(bed.id)}')">View Details</button>`}
                <button type="button" class="pg-btn pg-btn-secondary" onclick="openPgEditBedModal('${esc(bed.id)}')">Edit</button>
                <button type="button" class="pg-btn pg-btn-danger" onclick="handlePgDeleteBed('${esc(bed.id)}')">Delete</button>
              </div>
            </div>
          `;
        }).join('');

    container.innerHTML = `
      <div class="pg-room-detail-bar">
        <button type="button" class="pg-btn pg-btn-secondary" onclick="closePgRoomDetailView()">← Back to All Rooms</button>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" id="pgBtnAddBedInRoom" class="pg-btn pg-btn-primary" onclick="openPgAddBedModal('${esc(room.id)}')">+ Add Bed</button>
          <button type="button" class="pg-btn pg-btn-secondary" onclick="openPgEditRoomModal('${esc(room.id)}')">Edit Room</button>
          <button type="button" class="pg-btn pg-btn-danger" onclick="handlePgDeleteRoom('${esc(room.id)}')">Delete Room</button>
        </div>
      </div>

      <div class="pg-room-detail-banner">
        <div>
          <div style="font-size:0.8rem;opacity:0.85;font-weight:600;">${esc(activePg.name)} • ${esc(room.floor)}</div>
          <div style="font-family:var(--font-heading);font-size:1.55rem;font-weight:800;margin:2px 0;">
            Room ${esc(room.roomNumber)} — ${esc(room.sharingType)} Sharing
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
            <span class="pg-hero-pill">${room.totalBeds} Total Bed${room.totalBeds === 1 ? '' : 's'}</span>
            <span class="pg-hero-pill">${room.occupiedBeds} Occupied</span>
            <span class="pg-hero-pill">${room.vacantBeds} Vacant</span>
            <span class="pg-hero-pill">Default Rent: ₹${room.defaultBedRent.toLocaleString('en-IN')}/bed</span>
            <span class="pg-hero-pill">Status: ${isInactive ? 'Inactive' : 'Active'}</span>
          </div>
        </div>
      </div>

      <div class="pg-card">
        <div class="pg-card-header">
          <div class="pg-card-title">Individual Beds in Room ${esc(room.roomNumber)}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <span class="pg-mini-bed-chip pg-bed-occupied"><span class="pg-bed-dot"></span>Occupied</span>
            <span class="pg-mini-bed-chip pg-bed-vacant"><span class="pg-bed-dot"></span>Vacant</span>
            <span class="pg-mini-bed-chip pg-bed-inactive"><span class="pg-bed-dot"></span>Inactive</span>
          </div>
        </div>
        <div class="pg-beds-grid">${bedsHtml}</div>
      </div>
    `;
  }

  // =========================================================================
  // PHASE 2: ROOM & BED MODAL CONTROLLERS
  // =========================================================================
  function populateRoomSharingSelect(selectEl, pg, currentVal) {
    if (!selectEl) return;
    const cfgs = pg && typeof svc().getPgSharingConfigs === 'function' ? svc().getPgSharingConfigs(pg) : [];
    const options = [];
    if (cfgs.length > 0) {
      cfgs.forEach(c => {
        const rentHint = pg.foodAvailability === 'Without Food' ? c.withoutFoodRent : c.withFoodRent;
        options.push(`<option value="cfg:${esc(c.id)}" data-beds="${c.bedCount}" data-name="${esc(c.sharingName)}" data-rent="${rentHint}">${esc(c.sharingName)} (${c.bedCount} Bed${c.bedCount === 1 ? '' : 's'})</option>`);
      });
    } else {
      options.push(`<option value="Single">Single Sharing (1 Bed)</option>`);
      options.push(`<option value="Double">Double Sharing (2 Beds)</option>`);
      options.push(`<option value="Triple">Triple Sharing (3 Beds)</option>`);
    }
    options.push(`<option value="Custom">Custom Sharing (Define Any Bed Count)</option>`);
    selectEl.innerHTML = options.join('');
    if (currentVal && Array.from(selectEl.options).some(o => o.value === currentVal)) {
      selectEl.value = currentVal;
    }
  }

  function resolveRoomSharingChoice(selectEl) {
    if (!selectEl) return { sharingType: 'Double', sharingConfigId: null, sharingName: null };
    const val = selectEl.value;
    if (val && val.startsWith('cfg:')) {
      const opt = selectEl.options[selectEl.selectedIndex];
      const beds = parseInt(opt?.dataset?.beds || '2', 10) || 2;
      const name = opt?.dataset?.name || `${beds} Sharing`;
      const std = beds === 1 ? 'Single' : beds === 2 ? 'Double' : beds === 3 ? 'Triple' : 'Custom';
      return { sharingType: std, sharingConfigId: val.slice(4), sharingName: name };
    }
    return { sharingType: val || 'Custom', sharingConfigId: null, sharingName: val === 'Custom' ? null : val };
  }

  window.handlePgRoomSharingChange = function (mode, sharingVal) {
    const bedsInput = document.getElementById(mode === 'edit' ? 'pgEditRoomCustomBeds' : 'pgAddRoomCustomBeds');
    const rentInput = document.getElementById(mode === 'edit' ? 'pgEditRoomBedRent' : 'pgAddRoomBedRent');
    const sel = document.getElementById(mode === 'edit' ? 'pgEditRoomSharing' : 'pgAddRoomSharing');
    if (!bedsInput) return;

    if (sharingVal && sharingVal.startsWith('cfg:') && sel) {
      const opt = sel.options[sel.selectedIndex];
      const beds = parseInt(opt?.dataset?.beds || '1', 10) || 1;
      const rent = Number(opt?.dataset?.rent || 0);
      bedsInput.value = beds;
      bedsInput.readOnly = true;
      if (mode === 'add' && rentInput && rent > 0) rentInput.value = rent;
    } else if (sharingVal === 'Single') {
      bedsInput.value = 1;
      bedsInput.readOnly = true;
    } else if (sharingVal === 'Double') {
      bedsInput.value = 2;
      bedsInput.readOnly = true;
    } else if (sharingVal === 'Triple') {
      bedsInput.value = 3;
      bedsInput.readOnly = true;
    } else {
      bedsInput.readOnly = false;
      if (parseInt(bedsInput.value, 10) < 1 || !bedsInput.value) {
        bedsInput.value = 4;
      }
    }
  };

  window.openPgAddRoomModal = function () {
    const activePg = svc().state.activePgProperty;
    if (!activePg) {
      toast('Please create or select a PG property first.', 'error');
      return;
    }
    const form = document.getElementById('formPgAddRoom');
    if (form) form.reset();
    populateFloorSuggestions(activePg);
    document.getElementById('pgAddRoomPgLabel').textContent = activePg.name;
    document.getElementById('pgAddRoomFloor').value = '1st Floor';
    const sel = document.getElementById('pgAddRoomSharing');
    populateRoomSharingSelect(sel, activePg);
    if (sel && sel.options.length > 0) {
      const dbl = Array.from(sel.options).find(o => o.dataset?.beds === '2' || o.value === 'Double');
      sel.value = dbl ? dbl.value : sel.options[0].value;
      window.handlePgRoomSharingChange('add', sel.value);
    }
    document.getElementById('pgAddRoomStatus').value = 'active';
    const errBox = document.getElementById('pgAddRoomErrorBox');
    if (errBox) { errBox.style.display = 'none'; errBox.textContent = ''; }
    if (typeof window.openModal === 'function') window.openModal('modalPgAddRoom');
  };

  window.handlePgAddRoomSubmit = async function (e) {
    e.preventDefault();
    const errBox = document.getElementById('pgAddRoomErrorBox');
    const btn = document.getElementById('pgAddRoomSubmitBtn');
    if (errBox) errBox.style.display = 'none';
    if (btn) { btn.disabled = true; btn.textContent = 'Creating Room...'; }

    try {
      const sel = document.getElementById('pgAddRoomSharing');
      const choice = resolveRoomSharingChoice(sel);
      const customCount = document.getElementById('pgAddRoomCustomBeds').value;
      const res = await svc().createPgRoomWithBeds({
        roomNumber: document.getElementById('pgAddRoomNumber').value,
        floor: document.getElementById('pgAddRoomFloor').value,
        sharingType: choice.sharingType,
        sharingConfigId: choice.sharingConfigId,
        sharingName: choice.sharingName || (choice.sharingType === 'Custom' ? `${customCount} Sharing` : choice.sharingType),
        customSharingCount: customCount,
        defaultBedRent: document.getElementById('pgAddRoomBedRent').value,
        status: document.getElementById('pgAddRoomStatus').value
      });
      if (typeof window.closeModal === 'function') window.closeModal('modalPgAddRoom');
      toast(`Created Room ${res.room.roomNumber} with ${res.beds.length} bed(s)!`, 'success');
    } catch (err) {
      if (errBox) { errBox.textContent = err.message; errBox.style.display = 'block'; }
      toast(err.message, 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '+ Create Room & Beds'; }
    }
  };

  window.openPgEditRoomModal = function (roomId) {
    const activePg = svc().state.activePgProperty;
    if (!activePg) return;
    const rooms = svc().computePgRoomOverview(activePg.id);
    const room = rooms.find(r => r.id === roomId);
    if (!room) return;

    populateFloorSuggestions(activePg);
    document.getElementById('pgEditRoomId').value = room.id;
    document.getElementById('pgEditRoomNumber').value = room.roomNumber;
    document.getElementById('pgEditRoomFloor').value = room.floor;
    const sel = document.getElementById('pgEditRoomSharing');
    const preferredVal = room.sharingConfigId ? `cfg:${room.sharingConfigId}` : room.rawSharingType;
    populateRoomSharingSelect(sel, activePg, preferredVal);
    if (sel) {
      if (!Array.from(sel.options).some(o => o.value === preferredVal)) {
        sel.value = 'Custom';
      }
      window.handlePgRoomSharingChange('edit', sel.value);
    }
    document.getElementById('pgEditRoomCustomBeds').value = room.totalBeds;
    document.getElementById('pgEditRoomBedRent').value = room.defaultBedRent;
    document.getElementById('pgEditRoomStatus').value = room.status;

    const infoBox = document.getElementById('pgEditRoomOccupancyInfo');
    if (infoBox) {
      infoBox.innerHTML = `<span>Currently <strong>${room.occupiedBeds} occupied</strong> and <strong>${room.vacantBeds} vacant</strong> bed(s). Capacity cannot be reduced below ${room.occupiedBeds}, and occupied beds are never removed.</span>`;
    }

    const errBox = document.getElementById('pgEditRoomErrorBox');
    if (errBox) { errBox.style.display = 'none'; errBox.textContent = ''; }
    if (typeof window.openModal === 'function') window.openModal('modalPgEditRoom');
  };

  window.handlePgEditRoomSubmit = async function (e) {
    e.preventDefault();
    const roomId = document.getElementById('pgEditRoomId').value;
    const errBox = document.getElementById('pgEditRoomErrorBox');
    const btn = document.getElementById('pgEditRoomSubmitBtn');
    if (errBox) errBox.style.display = 'none';
    if (btn) { btn.disabled = true; btn.textContent = 'Saving...'; }

    try {
      const sel = document.getElementById('pgEditRoomSharing');
      const choice = resolveRoomSharingChoice(sel);
      const customCount = document.getElementById('pgEditRoomCustomBeds').value;
      const res = await svc().updatePgRoomAndSyncBeds(roomId, {
        roomNumber: document.getElementById('pgEditRoomNumber').value,
        floor: document.getElementById('pgEditRoomFloor').value,
        sharingType: choice.sharingType,
        sharingConfigId: choice.sharingConfigId,
        sharingName: choice.sharingName || (choice.sharingType === 'Custom' ? `${customCount} Sharing` : choice.sharingType),
        customSharingCount: customCount,
        defaultBedRent: document.getElementById('pgEditRoomBedRent').value,
        status: document.getElementById('pgEditRoomStatus').value
      });
      if (typeof window.closeModal === 'function') window.closeModal('modalPgEditRoom');
      const deltaNote = res.addedBeds > 0
        ? ` (+${res.addedBeds} new bed(s))`
        : (res.removedBeds > 0 ? ` (-${res.removedBeds} vacant bed(s))` : '');
      toast(`Updated Room ${res.room.roomNumber}${deltaNote}!`, 'success');
    } catch (err) {
      if (errBox) { errBox.textContent = err.message; errBox.style.display = 'block'; }
      toast(err.message, 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Save Room Changes'; }
    }
  };

  window.handlePgDeleteRoom = async function (roomId) {
    const activePg = svc().state.activePgProperty;
    if (!activePg) return;
    const rooms = svc().computePgRoomOverview(activePg.id);
    const room = rooms.find(r => r.id === roomId);
    if (!room) return;

    if (room.occupiedBeds > 0) {
      toast(`Cannot delete Room ${room.roomNumber} because ${room.occupiedBeds} bed(s) are occupied. Vacate all beds first.`, 'error');
      return;
    }

    if (!confirm(`Delete Room ${room.roomNumber} and its ${room.totalBeds} vacant bed(s)?`)) return;
    try {
      await svc().deletePgRoom(roomId);
      if (_pgRoomUiState.selectedRoomId === roomId) {
        _pgRoomUiState.selectedRoomId = null;
      }
      toast(`Deleted Room ${room.roomNumber}.`, 'info');
    } catch (err) {
      toast(err.message || 'Failed to delete room', 'error');
    }
  };

  window.openPgAddBedModal = function (roomId) {
    const room = svc().state.pgRooms.find(r => r.id === roomId);
    if (!room) return;
    const existingBeds = svc().state.pgBeds.filter(b => b.roomId === roomId);
    document.getElementById('pgAddBedRoomId').value = roomId;
    document.getElementById('pgAddBedRoomLabel').textContent = `Room ${room.roomNumber} (${room.floor || '1st Floor'})`;
    document.getElementById('pgAddBedNumber').value = `Bed ${existingBeds.length + 1}`;
    document.getElementById('pgAddBedRent').value = Number(room.defaultBedRent || 0);
    document.getElementById('pgAddBedStatus').value = 'vacant';
    const errBox = document.getElementById('pgAddBedErrorBox');
    if (errBox) { errBox.style.display = 'none'; errBox.textContent = ''; }
    if (typeof window.openModal === 'function') window.openModal('modalPgAddBed');
  };

  window.handlePgAddBedSubmit = async function (e) {
    e.preventDefault();
    const errBox = document.getElementById('pgAddBedErrorBox');
    const btn = document.getElementById('pgAddBedSubmitBtn');
    if (errBox) errBox.style.display = 'none';
    if (btn) { btn.disabled = true; btn.textContent = 'Adding...'; }

    try {
      const bed = await svc().addPgBed({
        roomId: document.getElementById('pgAddBedRoomId').value,
        bedNumber: document.getElementById('pgAddBedNumber').value,
        monthlyRent: document.getElementById('pgAddBedRent').value,
        status: document.getElementById('pgAddBedStatus').value
      });
      if (typeof window.closeModal === 'function') window.closeModal('modalPgAddBed');
      toast(`Added ${bed.bedNumber} to Room ${bed.roomNumber}!`, 'success');
    } catch (err) {
      if (errBox) { errBox.textContent = err.message; errBox.style.display = 'block'; }
      toast(err.message, 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '+ Add Bed'; }
    }
  };

  window.openPgEditBedModal = function (bedId) {
    const bed = svc().state.pgBeds.find(b => b.id === bedId);
    if (!bed) return;
    const isOccupied = bed.status === 'occupied' || Boolean(bed.currentTenantId);

    document.getElementById('pgEditBedId').value = bed.id;
    document.getElementById('pgEditBedNumber').value = bed.bedNumber || '';
    document.getElementById('pgEditBedRent').value = Number(bed.monthlyRent || 0);

    const statusGroup = document.getElementById('pgEditBedStatusGroup');
    const noticeBox = document.getElementById('pgEditBedOccupiedNotice');
    if (isOccupied) {
      if (statusGroup) statusGroup.style.display = 'none';
      if (noticeBox) {
        noticeBox.style.display = 'flex';
        noticeBox.innerHTML = `<span>This bed is <strong>Occupied</strong>${bed.currentTenantName ? ` by <strong>${esc(bed.currentTenantName)}</strong>` : ''}. Occupancy status and tenant allocation are protected and cannot be overwritten here.</span>`;
      }
    } else {
      if (statusGroup) statusGroup.style.display = 'block';
      document.getElementById('pgEditBedStatus').value = bed.status === 'inactive' ? 'inactive' : 'vacant';
      if (noticeBox) noticeBox.style.display = 'none';
    }

    const errBox = document.getElementById('pgEditBedErrorBox');
    if (errBox) { errBox.style.display = 'none'; errBox.textContent = ''; }
    if (typeof window.openModal === 'function') window.openModal('modalPgEditBed');
  };

  window.handlePgEditBedSubmit = async function (e) {
    e.preventDefault();
    const bedId = document.getElementById('pgEditBedId').value;
    const bed = svc().state.pgBeds.find(b => b.id === bedId);
    const isOccupied = bed && (bed.status === 'occupied' || Boolean(bed.currentTenantId));
    const errBox = document.getElementById('pgEditBedErrorBox');
    const btn = document.getElementById('pgEditBedSubmitBtn');
    if (errBox) errBox.style.display = 'none';
    if (btn) { btn.disabled = true; btn.textContent = 'Saving...'; }

    try {
      const payload = {
        bedNumber: document.getElementById('pgEditBedNumber').value,
        monthlyRent: document.getElementById('pgEditBedRent').value
      };
      if (!isOccupied) {
        payload.status = document.getElementById('pgEditBedStatus').value;
      }
      const updated = await svc().updatePgBed(bedId, payload);
      if (typeof window.closeModal === 'function') window.closeModal('modalPgEditBed');
      toast(`Updated ${updated.bedNumber}!`, 'success');
    } catch (err) {
      if (errBox) { errBox.textContent = err.message; errBox.style.display = 'block'; }
      toast(err.message, 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Save Bed Changes'; }
    }
  };

  window.handlePgDeleteBed = async function (bedId) {
    const bed = svc().state.pgBeds.find(b => b.id === bedId);
    if (!bed) return;
    if (bed.status === 'occupied' || bed.currentTenantId) {
      toast(`Cannot delete ${bed.bedNumber} because it is occupied${bed.currentTenantName ? ` by ${bed.currentTenantName}` : ''}.`, 'error');
      return;
    }
    if (!confirm(`Delete vacant ${bed.bedNumber} from Room ${bed.roomNumber}?`)) return;
    try {
      await svc().deletePgBed(bedId);
      toast(`Removed ${bed.bedNumber} from Room ${bed.roomNumber}.`, 'info');
    } catch (err) {
      toast(err.message || 'Failed to delete bed', 'error');
    }
  };

  window.openPgBedDetailsModal = function (bedId) {
    const bed = svc().state.pgBeds.find(b => b.id === bedId);
    if (!bed) return;
    const room = svc().state.pgRooms.find(r => r.id === bed.roomId);
    const activePg = svc().state.activePgProperty;
    const st = bed.status === 'occupied' ? 'Occupied' : (bed.status === 'inactive' ? 'Inactive' : 'Vacant');
    const body = document.getElementById('modalPgBedDetailsBody');
    if (body) {
      body.innerHTML = `
        <div class="detail-grid-2">
          <div class="detail-field-box"><span class="detail-field-label">PG Property</span><span class="detail-field-value">${esc(activePg ? activePg.name : 'PG')}</span></div>
          <div class="detail-field-box"><span class="detail-field-label">Room &amp; Floor</span><span class="detail-field-value">Room ${esc(bed.roomNumber)} (${esc(room ? room.floor : '—')})</span></div>
          <div class="detail-field-box"><span class="detail-field-label">Bed Number</span><span class="detail-field-value">${esc(bed.bedNumber)}</span></div>
          <div class="detail-field-box"><span class="detail-field-label">Occupancy Status</span><span class="detail-field-value">${esc(st)}</span></div>
          <div class="detail-field-box"><span class="detail-field-label">Monthly Rent</span><span class="detail-field-value">₹${Number(bed.monthlyRent || 0).toLocaleString('en-IN')}/mo</span></div>
          <div class="detail-field-box"><span class="detail-field-label">Tenant Reference</span><span class="detail-field-value">${bed.currentTenantName ? `${esc(bed.currentTenantName)}${bed.currentTenantId ? ` (${esc(bed.currentTenantId)})` : ''}` : 'Unassigned'}</span></div>
        </div>
      `;
    }
    if (typeof window.openModal === 'function') window.openModal('modalPgBedDetails');
  };

  // =========================================================================
  // PHASE 3: PG TENANT REGISTRATION, ALLOCATION, DIRECTORY & PROFILE
  // =========================================================================
  let _pgTenantUiState = {
    mode: 'list', // 'list' | 'register' | 'profile'
    selectedTenantId: null,
    search: '',
    pgFilter: 'active',
    roomFilter: 'all',
    foodFilter: 'all',
    paymentFilter: 'all',
    accountFilter: 'all',
    regStep: 1,
    regDraft: null,
    regTouched: {},
    regStep2SubmitAttempted: false,
    _occOpen: false,
    _occHighlightIdx: -1,
    revealedTempPassByTenantId: {}
  };

  function todayIsoDate() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function formatInr(amount) {
    return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
  }

  function paymentBadgeHtml(status) {
    const s = String(status || 'unpaid').toLowerCase();
    const cls = s === 'paid' ? 'pg-status-paid'
      : s === 'partial' ? 'pg-status-partial'
      : s === 'unpaid' ? 'pg-status-unpaid'
      : 'pg-status-pending';
    const label = s.charAt(0).toUpperCase() + s.slice(1);
    return `<span class="pg-status-badge ${cls}">${esc(label)}</span>`;
  }

  function accountBadgeHtml(tenant) {
    const st = String(tenant.loginStatus || 'not_created').toLowerCase();
    const accSt = String(tenant.accountStatus || '').toLowerCase();
    const linkedUser = (svc().state.linkedUsers || []).find(
      u => tenant.tenantAuthUid && (u.uid === tenant.tenantAuthUid || u.id === tenant.tenantAuthUid)
    );
    const liveIsFirstLogin = (linkedUser && typeof linkedUser.isFirstLogin === 'boolean')
      ? linkedUser.isFirstLogin
      : Boolean(tenant.isFirstLogin);
    if (st === 'disabled') {
      return `<span class="pg-status-badge pg-status-unpaid">Disabled</span>`;
    }
    if (st === 'active' && accSt === 'reused_linked') {
      return `<span class="pg-status-badge pg-badge-indigo">Reused / Linked</span>`;
    }
    if (st === 'active') {
      return `<span class="pg-status-badge pg-status-paid">Active${liveIsFirstLogin ? ' (1st Login)' : ''}</span>`;
    }
    return `<span class="pg-status-badge pg-status-pending">Not Created</span>`;
  }

  function computeRegDraftRentMetadata(d) {
    const pgProps = svc().state.pgProperties || [];
    const pg = pgProps.find(p => p.id === d.pgId) || null;
    const room = (svc().state.pgRooms || []).find(r => r.id === d.roomId) || null;
    const bed = (svc().state.pgBeds || []).find(b => b.id === d.bedId) || null;
    if (!pg || !room) {
      return {
        allowedFoods: ['With Food', 'Without Food'],
        foodPreference: d.foodPreference || 'With Food',
        monthlyRent: Number(d.monthlyRent || 0),
        sharingType: '',
        sharingConfigId: null,
        rentConfigVersion: 0,
        rentConfigReference: '',
        isLegacyFallback: true
      };
    }
    const allowedFoods = typeof svc().getAllowedFoodPreferences === 'function'
      ? svc().getAllowedFoodPreferences(pg)
      : ['With Food', 'Without Food'];
    let nextFood = d.foodPreference;
    if (!allowedFoods.includes(nextFood)) {
      nextFood = allowedFoods[0];
    }
    const resolved = typeof svc().resolveApplicableTenantRent === 'function'
      ? svc().resolveApplicableTenantRent(pg, room, bed, nextFood)
      : {
          foodPreference: nextFood,
          monthlyRent: bed ? Number(bed.monthlyRent || 0) : Number(room.defaultBedRent || 0),
          applicableMonthlyRent: bed ? Number(bed.monthlyRent || 0) : Number(room.defaultBedRent || 0),
          sharingType: room.sharingName || room.sharingType || 'Double',
          sharingConfigId: room.sharingConfigId || null,
          rentConfigVersion: pg.rentConfigVersion || 0,
          rentConfigReference: `${pg.id}:v${pg.rentConfigVersion || 0}`,
          isLegacyFallback: true
        };
    return { allowedFoods, ...resolved };
  }

  function applyResolvedRentToDraft(d) {
    const meta = computeRegDraftRentMetadata(d);
    d.foodPreference = meta.foodPreference;
    d.sharingConfigId = meta.sharingConfigId;
    d.sharingType = meta.sharingType;
    d.rentConfigVersion = meta.rentConfigVersion;
    d.rentConfigReference = meta.rentConfigReference;
    d.isLegacyFallback = meta.isLegacyFallback;
    d.monthlyRent = meta.monthlyRent;
    d.advanceDueAmount = meta.monthlyRent;
    if (d.advanceStatus === 'paid') {
      d.advancePaidAmount = meta.monthlyRent;
    } else if (d.advanceStatus === 'unpaid') {
      d.advancePaidAmount = 0;
    } else if (d.advancePaidAmount >= d.advanceDueAmount) {
      d.advancePaidAmount = Math.max(0, Math.round(meta.monthlyRent / 2));
    }
  }

  function createEmptyRegDraft(prefillPgId, prefillRoomId, prefillBedId) {
    const pgProps = svc().state.pgProperties || [];
    const activePg = svc().state.activePgProperty;
    const pgId = prefillPgId || (activePg ? activePg.id : (pgProps[0] ? pgProps[0].id : ''));
    const pg = pgProps.find(p => p.id === pgId) || null;
    const allowedFoods = pg && typeof svc().getAllowedFoodPreferences === 'function'
      ? svc().getAllowedFoodPreferences(pg)
      : ['With Food', 'Without Food'];
    const rooms = svc().state.pgRooms.filter(r => r.pgId === pgId);
    const roomId = prefillRoomId || (rooms[0] ? rooms[0].id : '');
    let bed = null;
    if (prefillBedId) {
      bed = svc().state.pgBeds.find(b => b.id === prefillBedId && b.pgId === pgId && b.status === 'vacant');
    } else if (roomId) {
      bed = svc().state.pgBeds.find(b => b.roomId === roomId && b.status === 'vacant');
    }
    const rent = bed ? Number(bed.monthlyRent || 0) : (rooms[0] ? Number(rooms[0].defaultBedRent || 0) : 0);
    const today = todayIsoDate();

    const draft = {
      pgId,
      roomId: bed ? bed.roomId : roomId,
      bedId: bed ? bed.id : '',
      foodPreference: allowedFoods[0] || 'With Food',
      sharingConfigId: null,
      sharingType: '',
      rentConfigVersion: 1,
      rentConfigReference: '',
      isLegacyFallback: false,
      moveInDate: today,
      name: '',
      mobile: '',
      email: '',
      gender: 'Male',
      occupation: '',
      totalMembers: 1,
      currentAddress: '',
      emergencyContact: '',
      idProofType: 'Aadhaar Card',
      documentNumber: '',
      createTenantLogin: true,
      temporaryPassword: typeof svc().generateSecureTempPassword === 'function'
        ? svc().generateSecureTempPassword()
        : 'Rentora@982',
      monthlyRent: rent,
      advancePeriod: 'First Month Advance',
      advanceStatus: 'paid',
      advanceDueAmount: rent,
      advancePaidAmount: rent,
      advancePaymentDate: today,
      advanceMethod: 'UPI',
      advanceTxnRef: '',
      advanceNotes: '',
      securityDepositStatus: 'paid',
      securityDepositAmount: rent,
      securityDepositPaidAmount: rent,
      securityDepositPaymentDate: today,
      securityDepositMethod: 'UPI',
      securityDepositTxnRef: '',
      securityDepositRefundable: true,
      securityDepositNotes: '',
      stepError: ''
    };
    applyResolvedRentToDraft(draft);
    draft.securityDepositAmount = draft.monthlyRent;
    draft.securityDepositPaidAmount = draft.monthlyRent;
    return draft;
  }

  function getFilteredPgTenants() {
    const pgState = svc().state;
    const activePg = pgState.activePgProperty;
    const resolvedPgFilter = _pgTenantUiState.pgFilter === 'active'
      ? (activePg ? activePg.id : 'all')
      : _pgTenantUiState.pgFilter;

    const searchQ = String(_pgTenantUiState.search || '').trim().toLowerCase();
    const roomFilter = _pgTenantUiState.roomFilter;
    const foodFilter = _pgTenantUiState.foodFilter;
    const payFilter = _pgTenantUiState.paymentFilter;
    const accFilter = _pgTenantUiState.accountFilter;

    return (pgState.pgTenants || []).filter(t => {
      if (t.status && t.status !== 'active') return false;
      if (resolvedPgFilter && resolvedPgFilter !== 'all' && t.pgId !== resolvedPgFilter) return false;
      if (roomFilter && roomFilter !== 'all' && t.roomId !== roomFilter) return false;
      if (foodFilter && foodFilter !== 'all') {
        const tf = String(t.foodPreference || '').trim().toLowerCase();
        if (tf !== foodFilter.toLowerCase()) return false;
      }
      if (payFilter && payFilter !== 'all') {
        const advSt = String(t.advancePaymentStatus || t.paymentStatus || 'unpaid').toLowerCase();
        if (advSt !== payFilter) return false;
      }
      if (accFilter && accFilter !== 'all') {
        const st = String(t.loginStatus || 'not_created').toLowerCase();
        const accSt = String(t.accountStatus || '').toLowerCase();
        if (accFilter === 'reused_linked') {
          if (!(st === 'active' && accSt === 'reused_linked')) return false;
        } else if (st !== accFilter) {
          return false;
        }
      }
      if (searchQ) {
        const hay = `${t.name || ''} ${t.mobile || ''} ${t.email || ''} ${t.roomNumber || ''}`.toLowerCase();
        if (!hay.includes(searchQ)) return false;
      }
      return true;
    }).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }

  function renderPgTenantTableMarkup(tenants) {
    if (!tenants || tenants.length === 0) {
      return `
        <div class="pg-empty-box" style="padding:34px 20px;">
          <div style="font-weight:700;font-size:1rem;color:#0F172A;margin-bottom:6px;">No PG Tenants Match Current Filters</div>
          <p style="font-size:0.86rem;color:#64748B;margin-bottom:14px;">Adjust your filters or register a new PG tenant and allocate a vacant bed.</p>
          <button type="button" class="pg-btn pg-btn-primary" onclick="openPgTenantRegistrationFlow()">+ Register New Tenant</button>
        </div>
      `;
    }

    const pgProps = svc().state.pgProperties || [];
    const pgNameMap = {};
    pgProps.forEach(pg => { pgNameMap[pg.id] = pg.name; });

    return `
      <div class="pg-table-wrap pg-tenant-directory-wrap">
        <table class="pg-table pg-tenant-directory-table">
          <thead>
            <tr>
              <th>Tenant</th>
              <th>Contact</th>
              <th>PG • Room • Bed</th>
              <th class="pg-col-food">Food Preference</th>
              <th>Monthly Rent</th>
              <th>Advance Rent</th>
              <th>Security Deposit</th>
              <th class="pg-col-tenant-app">Tenant App</th>
              <th style="text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${tenants.map(t => {
              const advDue = Number(t.advanceDueAmount || 0);
              const advPaid = Number(t.advancePaidAmount || 0);
              const depDue = Number(t.securityDepositAmount || 0);
              const depPaid = Number(t.securityDepositPaidAmount || 0);
              const pgLabel = pgNameMap[t.pgId] || 'PG';
              const actualRent = Number(t.applicableMonthlyRent ?? t.monthlyRent ?? t.rent ?? 0);
              const foodPref = t.foodPreference || 'Not Set';
              const foodCls = foodPref === 'With Food' ? 'pg-status-paid' : (foodPref === 'Without Food' ? 'pg-status-partial' : 'pg-status-pending');

              return `
                <tr>
                  <td>
                    <div style="display:flex;align-items:center;gap:10px;">
                      <div class="pg-tenant-avatar pg-avatar-indigo">${esc(initials(t.name))}</div>
                      <div>
                        <div style="font-weight:700;color:#0F172A;cursor:pointer;" onclick="openPgTenantProfile('${esc(t.id)}')">${esc(t.name)}</div>
                        <div style="font-size:0.75rem;color:#64748B;">${esc(t.gender || '—')} • Move-in ${esc(t.moveInDate || '—')}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style="font-weight:600;color:#0F172A;">${esc(t.mobile || '—')}</div>
                    <div style="font-size:0.75rem;color:#64748B;">${t.email ? esc(t.email) : '—'}</div>
                  </td>
                  <td>
                    <div style="font-weight:600;color:#1E293B;">${esc(pgLabel)}</div>
                    <div style="font-size:0.76rem;color:#4F46E5;font-weight:700;">Room ${esc(t.roomNumber || '—')} • ${esc(t.bedNumber || '—')}</div>
                  </td>
                  <td class="pg-col-food"><span class="pg-status-badge ${foodCls}">${esc(foodPref)}</span></td>
                  <td style="font-weight:700;color:#0F172A;">${formatInr(actualRent)}</td>
                  <td>
                    <div>${paymentBadgeHtml(t.advancePaymentStatus || t.paymentStatus)}</div>
                    <div style="font-size:0.74rem;color:#64748B;margin-top:3px;">${formatInr(advPaid)} / ${formatInr(advDue)}</div>
                  </td>
                  <td>
                    <div>${paymentBadgeHtml(t.securityDepositStatus)}</div>
                    <div style="font-size:0.74rem;color:#64748B;margin-top:3px;">${formatInr(depPaid)} / ${formatInr(depDue)} ${t.securityDepositRefundable === false ? '(Non-Ref)' : '(Ref)'}</div>
                  </td>
                  <td class="pg-col-tenant-app">${accountBadgeHtml(t)}</td>
                  <td style="text-align:right;white-space:nowrap;">
                    <button type="button" class="pg-btn pg-btn-secondary" style="padding:6px 10px;font-size:0.78rem;" onclick="openPgTenantProfile('${esc(t.id)}')">Profile</button>
                    <button type="button" class="pg-btn pg-btn-secondary" style="padding:6px 10px;font-size:0.78rem;" onclick="openPgEditTenantModal('${esc(t.id)}')">Edit</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderPgTenantsListView(container) {
    const pgState = svc().state;
    const activePg = pgState.activePgProperty;
    const pgProps = pgState.pgProperties || [];

    if (pgProps.length === 0) {
      container.innerHTML = `
        <div class="pg-placeholder-card">
          <div class="pg-placeholder-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
          </div>
          <h2 style="font-family:var(--font-heading);font-size:1.25rem;font-weight:800;">Add a PG Property First</h2>
          <p style="max-width:480px;font-size:0.9rem;color:#64748B;">Create a PG property and at least one room with vacant beds before registering tenants.</p>
          <button type="button" class="pg-btn pg-btn-primary" onclick="navigatePgRoute('add-property')">+ Add PG Property</button>
        </div>
      `;
      return;
    }

    const resolvedPgFilter = _pgTenantUiState.pgFilter === 'active'
      ? (activePg ? activePg.id : 'all')
      : _pgTenantUiState.pgFilter;

    const availableRooms = (pgState.pgRooms || []).filter(r =>
      resolvedPgFilter === 'all' ? true : r.pgId === resolvedPgFilter
    );

    if (_pgTenantUiState.roomFilter !== 'all' && !availableRooms.some(r => r.id === _pgTenantUiState.roomFilter)) {
      _pgTenantUiState.roomFilter = 'all';
    }

    const filteredTenants = getFilteredPgTenants();
    const activePgStats = svc().computePgDashboardStats(resolvedPgFilter !== 'all' ? resolvedPgFilter : null);

    container.innerHTML = `
      <div class="pg-panel-header">
        <div>
          <div class="pg-panel-title">PG Tenants &amp; Bed Allocation</div>
          <div class="pg-panel-sub">
            Showing <strong>${filteredTenants.length}</strong> tenant(s) •
            <strong>${activePgStats.vacantBeds}</strong> vacant bed(s) available •
            Advance Collected: <strong>${formatInr(activePgStats.advanceRentReceived)}</strong> •
            Deposits Held: <strong>${formatInr(activePgStats.totalSecurityDepositsHeld)}</strong>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="pg-btn pg-btn-secondary" onclick="navigatePgRoute('rooms')">View Rooms &amp; Beds</button>
          <button type="button" class="pg-btn pg-btn-primary" onclick="openPgTenantRegistrationFlow()">+ Register New Tenant</button>
        </div>
      </div>

      <div class="pg-card" style="margin-bottom:18px;">
        <div class="pg-tenant-filters-bar">
          <div style="flex:1;min-width:200px;">
            <input type="search" id="pgTenantSearchInput" class="form-control" placeholder="Search by name, mobile number, or email..." value="${esc(_pgTenantUiState.search)}" oninput="updatePgTenantFilter('search', this.value)">
          </div>
          <select id="pgTenantPgFilter" class="form-control" style="max-width:210px;" onchange="updatePgTenantFilter('pgFilter', this.value)">
            <option value="all" ${resolvedPgFilter === 'all' ? 'selected' : ''}>All PG Properties</option>
            ${pgProps.map(pg => `<option value="${esc(pg.id)}" ${resolvedPgFilter === pg.id ? 'selected' : ''}>${esc(pg.name)}</option>`).join('')}
          </select>
          <select id="pgTenantRoomFilter" class="form-control" style="max-width:170px;" onchange="updatePgTenantFilter('roomFilter', this.value)">
            <option value="all" ${_pgTenantUiState.roomFilter === 'all' ? 'selected' : ''}>All Rooms</option>
            ${availableRooms.map(r => `<option value="${esc(r.id)}" ${_pgTenantUiState.roomFilter === r.id ? 'selected' : ''}>Room ${esc(r.roomNumber)}</option>`).join('')}
          </select>
          <select id="pgTenantFoodFilter" class="form-control" style="max-width:165px;" onchange="updatePgTenantFilter('foodFilter', this.value)">
            <option value="all" ${_pgTenantUiState.foodFilter === 'all' ? 'selected' : ''}>All Food Plans</option>
            <option value="With Food" ${_pgTenantUiState.foodFilter === 'With Food' ? 'selected' : ''}>With Food</option>
            <option value="Without Food" ${_pgTenantUiState.foodFilter === 'Without Food' ? 'selected' : ''}>Without Food</option>
          </select>
          <select id="pgTenantPaymentFilter" class="form-control" style="max-width:165px;" onchange="updatePgTenantFilter('paymentFilter', this.value)">
            <option value="all" ${_pgTenantUiState.paymentFilter === 'all' ? 'selected' : ''}>All Advance Status</option>
            <option value="paid" ${_pgTenantUiState.paymentFilter === 'paid' ? 'selected' : ''}>Advance Paid</option>
            <option value="partial" ${_pgTenantUiState.paymentFilter === 'partial' ? 'selected' : ''}>Advance Partial</option>
            <option value="unpaid" ${_pgTenantUiState.paymentFilter === 'unpaid' ? 'selected' : ''}>Advance Unpaid</option>
          </select>
          <select id="pgTenantAccountFilter" class="form-control" style="max-width:180px;" onchange="updatePgTenantFilter('accountFilter', this.value)">
            <option value="all" ${_pgTenantUiState.accountFilter === 'all' ? 'selected' : ''}>All App Accounts</option>
            <option value="active" ${_pgTenantUiState.accountFilter === 'active' ? 'selected' : ''}>App Active</option>
            <option value="reused_linked" ${_pgTenantUiState.accountFilter === 'reused_linked' ? 'selected' : ''}>Reused / Linked</option>
            <option value="not_created" ${_pgTenantUiState.accountFilter === 'not_created' ? 'selected' : ''}>Not Created</option>
            <option value="disabled" ${_pgTenantUiState.accountFilter === 'disabled' ? 'selected' : ''}>Disabled</option>
          </select>
        </div>
        <div id="pgTenantListTableContainer" style="margin-top:16px;">
          ${renderPgTenantTableMarkup(filteredTenants)}
        </div>
      </div>

      ${(() => {
        const vacates = typeof svc().getPgVacateHistory === 'function' ? svc().getPgVacateHistory(resolvedPgFilter) : [];
        return `
          <div class="pg-card" id="pgVacateHistorySection" style="margin-top:18px;">
            <div class="pg-payment-box-header" style="margin-bottom:12px;">
              <div>
                <div class="pg-card-title">Vacate &amp; Checkout History (${vacates.length})</div>
                <div style="font-size:0.8rem;color:#64748B;">Historical tenant checkouts, final prorated rent, advance/deposit settlements, and freed beds.</div>
              </div>
            </div>
            ${vacates.length === 0 ? `<div class="pg-empty-box">No bed checkouts recorded yet for the selected filter.</div>` : `
              <div class="pg-table-wrap">
                <table class="pg-table">
                  <thead>
                    <tr>
                      <th>Checkout Ref</th>
                      <th>Tenant</th>
                      <th>PG • Room • Bed</th>
                      <th>Stay Period</th>
                      <th>Reason</th>
                      <th>Final Settlement</th>
                      <th style="text-align:right;">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${vacates.map(v => {
                      const sb = v.settlementBreakdown || {};
                      const netLabel = v.totalRefundedAmount > 0
                        ? `Refunded ${formatInr(v.totalRefundedAmount)}`
                        : v.collectedAmount > 0
                          ? `Collected ${formatInr(v.collectedAmount)}`
                          : v.pendingBalanceAfterCheckout > 0
                            ? `Pending ${formatInr(v.pendingBalanceAfterCheckout)}`
                            : `Settled (₹0)`;
                      return `
                        <tr>
                          <td><strong style="font-family:monospace;">${esc(v.vacateNumber || v.id)}</strong></td>
                          <td>
                            <div style="font-weight:700;color:#0F172A;cursor:pointer;" onclick="openPgTenantProfile('${esc(v.pgTenantId)}')">${esc(v.tenantName)}</div>
                            <div style="font-size:0.75rem;color:#64748B;">${esc(v.tenantMobile || '—')}</div>
                          </td>
                          <td>
                            <div style="font-weight:600;">${esc(v.pgName)}</div>
                            <div style="font-size:0.75rem;color:#4F46E5;">Room ${esc(v.roomNumber)} • ${esc(v.bedNumber)}</div>
                          </td>
                          <td>
                            <div style="font-size:0.8rem;">${esc(v.moveInDate || '—')} → <strong>${esc(v.vacatingDate)}</strong></div>
                            <div style="font-size:0.73rem;color:#64748B;">Final Month Rent: ${formatInr(sb.currentMonthRentDue ?? v.proratedCurrentMonthRent)}</div>
                          </td>
                          <td style="font-size:0.8rem;max-width:180px;">${esc(v.reason || '—')}</td>
                          <td>
                            <span class="pg-status-badge ${v.pendingBalanceAfterCheckout > 0 ? 'pg-status-partial' : 'pg-status-paid'}">${esc(netLabel)}</span>
                          </td>
                          <td style="text-align:right;">
                            <button type="button" class="pg-btn pg-btn-secondary" style="padding:5px 10px;font-size:0.78rem;" onclick="openPgVacateDetailsModal('${esc(v.id)}')">View Details</button>
                          </td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        `;
      })()}
    `;
  }

  window.updatePgTenantFilter = function (field, value) {
    _pgTenantUiState[field] = value;
    if (field === 'pgFilter') {
      _pgTenantUiState.roomFilter = 'all';
      renderPgTenantsPanel();
      return;
    }
    if (field === 'search') {
      const tableBox = document.getElementById('pgTenantListTableContainer');
      if (tableBox) {
        tableBox.innerHTML = renderPgTenantTableMarkup(getFilteredPgTenants());
        return;
      }
    }
    renderPgTenantsPanel();
  };

  function captureRegDraftFromDom() {
    const d = _pgTenantUiState.regDraft;
    if (!d) return;
    const val = (id) => {
      const el = document.getElementById(id);
      return el ? el.value : undefined;
    };
    const checked = (id) => {
      const el = document.getElementById(id);
      return el ? Boolean(el.checked) : undefined;
    };

    if (_pgTenantUiState.regStep === 1) {
      if (val('pgRegMoveInDate') !== undefined) d.moveInDate = val('pgRegMoveInDate');
    } else if (_pgTenantUiState.regStep === 2) {
      if (val('pgRegName') !== undefined) d.name = val('pgRegName').trim();
      if (val('pgRegMobile') !== undefined) d.mobile = val('pgRegMobile');
      if (val('pgRegEmail') !== undefined) d.email = val('pgRegEmail').trim();
      if (val('pgRegGender') !== undefined) d.gender = val('pgRegGender');
      if (val('pgRegOccupation') !== undefined) d.occupation = val('pgRegOccupation').trim();
      if (val('pgRegTotalMembers') !== undefined) d.totalMembers = Math.max(1, parseInt(val('pgRegTotalMembers'), 10) || 1);
      if (val('pgRegCurrentAddress') !== undefined) d.currentAddress = val('pgRegCurrentAddress').trim();
      if (val('pgRegEmergencyContact') !== undefined) d.emergencyContact = val('pgRegEmergencyContact').trim();
      if (val('pgRegIdProofType') !== undefined) d.idProofType = val('pgRegIdProofType');
      if (val('pgRegDocumentNumber') !== undefined) d.documentNumber = val('pgRegDocumentNumber');
      const loginChk = checked('pgRegCreateLogin');
      if (loginChk !== undefined) d.createTenantLogin = loginChk;
      if (val('pgRegTempPassword') !== undefined) d.temporaryPassword = val('pgRegTempPassword').trim();
    } else if (_pgTenantUiState.regStep === 3) {
      if (val('pgRegMonthlyRent') !== undefined) d.monthlyRent = Math.max(0, Number(val('pgRegMonthlyRent')) || 0);
      if (val('pgRegAdvancePeriod') !== undefined) d.advancePeriod = val('pgRegAdvancePeriod').trim();
      if (val('pgRegAdvanceStatus') !== undefined) d.advanceStatus = val('pgRegAdvanceStatus');
      if (val('pgRegAdvanceDue') !== undefined) d.advanceDueAmount = Math.max(0, Number(val('pgRegAdvanceDue')) || 0);
      if (val('pgRegAdvancePaid') !== undefined) d.advancePaidAmount = Math.max(0, Number(val('pgRegAdvancePaid')) || 0);
      if (val('pgRegAdvanceDate') !== undefined) d.advancePaymentDate = val('pgRegAdvanceDate');
      if (val('pgRegAdvanceMethod') !== undefined) d.advanceMethod = val('pgRegAdvanceMethod');
      if (val('pgRegAdvanceTxnRef') !== undefined) d.advanceTxnRef = val('pgRegAdvanceTxnRef').trim();
      if (val('pgRegAdvanceNotes') !== undefined) d.advanceNotes = val('pgRegAdvanceNotes').trim();

      if (val('pgRegDepositStatus') !== undefined) d.securityDepositStatus = val('pgRegDepositStatus');
      if (val('pgRegDepositDue') !== undefined) d.securityDepositAmount = Math.max(0, Number(val('pgRegDepositDue')) || 0);
      if (val('pgRegDepositPaid') !== undefined) d.securityDepositPaidAmount = Math.max(0, Number(val('pgRegDepositPaid')) || 0);
      if (val('pgRegDepositDate') !== undefined) d.securityDepositPaymentDate = val('pgRegDepositDate');
      if (val('pgRegDepositMethod') !== undefined) d.securityDepositMethod = val('pgRegDepositMethod');
      if (val('pgRegDepositTxnRef') !== undefined) d.securityDepositTxnRef = val('pgRegDepositTxnRef').trim();
      const refSel = val('pgRegDepositRefundable');
      if (refSel !== undefined) d.securityDepositRefundable = refSel !== 'non_refundable';
      if (val('pgRegDepositNotes') !== undefined) d.securityDepositNotes = val('pgRegDepositNotes').trim();
    }
  }

  function renderPgTenantRegistrationView(container) {
    const pgState = svc().state;
    const pgProps = pgState.pgProperties || [];
    if (!_pgTenantUiState.regDraft) {
      _pgTenantUiState.regDraft = createEmptyRegDraft();
    }
    const d = _pgTenantUiState.regDraft;
    const step = _pgTenantUiState.regStep || 1;

    const selectedPg = pgProps.find(p => p.id === d.pgId) || null;
    const roomsInPg = (pgState.pgRooms || []).filter(r => r.pgId === d.pgId);
    const selectedRoom = roomsInPg.find(r => r.id === d.roomId) || null;
    const bedsInRoom = (pgState.pgBeds || [])
      .filter(b => b.roomId === d.roomId)
      .sort((a, b) => String(a.bedNumber || '').localeCompare(String(b.bedNumber || ''), undefined, { numeric: true }));
    const selectedBed = bedsInRoom.find(b => b.id === d.bedId) || null;

    const stepperHtml = [
      { num: 1, label: '1. PG, Room & Bed' },
      { num: 2, label: '2. Tenant Details & Login' },
      { num: 3, label: '3. Advance & Deposit' },
      { num: 4, label: '4. Payment Summary' }
    ].map(st => `
      <div class="pg-step-pill ${step === st.num ? 'active' : (step > st.num ? 'done' : '')}">
        <span>${esc(st.label)}</span>
      </div>
    `).join('');

    const errorBanner = d.stepError
      ? `<div id="pgRegStepErrorBanner" class="pg-alert-banner pg-alert-warn" style="margin-bottom:14px;">${esc(d.stepError)}</div>`
      : `<div id="pgRegStepErrorBanner" class="pg-alert-banner pg-alert-warn" style="display:none;margin-bottom:14px;"></div>`;

    let stepBodyHtml = '';

    if (step === 1) {
      const rentMeta = computeRegDraftRentMetadata(d);
      d.foodPreference = rentMeta.foodPreference;
      d.monthlyRent = rentMeta.monthlyRent;
      d.sharingType = rentMeta.sharingType;
      d.rentConfigReference = rentMeta.rentConfigReference;

      const foodOptionsHtml = rentMeta.allowedFoods.map(opt => {
        const previewMeta = selectedRoom && selectedPg && typeof svc().resolveApplicableTenantRent === 'function'
          ? svc().resolveApplicableTenantRent(selectedPg, selectedRoom, selectedBed, opt)
          : { applicableMonthlyRent: d.monthlyRent };
        const isSel = d.foodPreference === opt;
        return `
          <button type="button" class="pg-food-option-btn ${isSel ? 'selected' : ''}" onclick="selectPgRegFood('${esc(opt)}')">
            <div>
              <strong style="font-size:0.9rem;color:#0F172A;">${esc(opt)}</strong>
              <div style="font-size:0.74rem;color:#64748B;">${opt === 'With Food' ? 'Meals included for this tenant' : 'Room only (no meal plan)'}</div>
            </div>
            <div style="font-family:var(--font-heading);font-weight:800;font-size:1rem;color:#4F46E5;">
              ${formatInr(previewMeta.applicableMonthlyRent)}<span style="font-size:0.72rem;font-weight:500;color:#64748B;">/mo</span>
            </div>
          </button>
        `;
      }).join('');

      const bedsGridHtml = !selectedRoom
        ? `<div class="pg-empty-box">Select a room in ${esc(selectedPg ? selectedPg.name : 'your PG')} to inspect individual beds.</div>`
        : bedsInRoom.length === 0
          ? `<div class="pg-empty-box">No beds configured in Room ${esc(selectedRoom.roomNumber)}. Add beds under Rooms &amp; Beds first.</div>`
          : `
            <div class="pg-bed-picker-grid">
              ${bedsInRoom.map(bed => {
                const isOccupied = bed.status === 'occupied' || Boolean(bed.currentTenantId);
                const isInactive = bed.status === 'inactive';
                const isVacant = !isOccupied && !isInactive;
                const isSelected = isVacant && d.bedId === bed.id;
                const stCls = isOccupied ? 'occupied' : (isInactive ? 'inactive' : 'vacant');
                const stText = isOccupied ? 'Occupied' : (isInactive ? 'Inactive' : 'Vacant');
                const pillCls = isOccupied ? 'pg-status-paid' : (isInactive ? 'pg-status-pending' : 'pg-status-partial');

                return `
                  <button type="button" class="pg-bed-pick-card ${stCls} ${isSelected ? 'selected' : ''}"
                    ${isVacant ? '' : 'disabled'}
                    onclick="${isVacant ? `selectPgRegBed('${esc(bed.id)}')` : ''}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                      <strong style="font-size:0.95rem;color:#0F172A;">${esc(bed.bedNumber)}</strong>
                      <span class="pg-status-badge ${pillCls}">${stText}</span>
                    </div>
                    <div style="font-weight:700;color:#4F46E5;font-size:0.86rem;">
                      ${isOccupied ? `${formatInr(bed.monthlyRent)}/mo` : `${formatInr(rentMeta.monthlyRent)}/mo`}
                    </div>
                    <div style="font-size:0.74rem;color:#64748B;">
                      ${isOccupied ? `Assigned: ${esc(bed.currentTenantName || 'Occupied')}` : (isInactive ? 'Unavailable (Inactive)' : (isSelected ? '✓ Selected for Allocation' : 'Click to allocate'))}
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          `;

      stepBodyHtml = `
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="pgRegPgSelect">Allocated PG Property <span style="color:#EF4444;">*</span></label>
            <select id="pgRegPgSelect" class="form-control" onchange="selectPgRegProperty(this.value)">
              ${pgProps.map(pg => `<option value="${esc(pg.id)}" ${d.pgId === pg.id ? 'selected' : ''}>${esc(pg.name)} (${esc(pg.pgType || 'Co-living')} • ${esc(pg.foodAvailability || 'Both')})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="pgRegRoomSelect">Select Room <span style="color:#EF4444;">*</span></label>
            <select id="pgRegRoomSelect" class="form-control" onchange="selectPgRegRoom(this.value)">
              ${roomsInPg.length === 0 ? `<option value="">No rooms in this PG</option>` : ''}
              ${roomsInPg.map(r => {
                const roomBeds = (pgState.pgBeds || []).filter(b => b.roomId === r.id);
                const vacantCount = roomBeds.filter(b => b.status === 'vacant' && !b.currentTenantId).length;
                const shLabel = r.sharingName || (r.sharingType === 'Custom' ? `${roomBeds.length || r.totalBeds} Sharing` : r.sharingType);
                return `<option value="${esc(r.id)}" ${d.roomId === r.id ? 'selected' : ''}>Room ${esc(r.roomNumber)} (${esc(r.floor || '1st Floor')} • ${esc(shLabel)} • ${vacantCount} Vacant)</option>`;
              }).join('')}
            </select>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="pgRegMoveInDate">Allocation / Move-In Date <span style="color:#EF4444;">*</span></label>
            <input type="date" id="pgRegMoveInDate" class="form-control" value="${esc(d.moveInDate)}">
          </div>
          <div class="form-group">
            <label class="form-label">Auto-Calculated Monthly Rent Preview</label>
            <div style="padding:10px 12px;border-radius:10px;background:#EEF2FF;border:1px solid #C7D2FE;font-size:0.84rem;color:#0F172A;">
              ${selectedBed && selectedRoom && selectedPg
                ? `<strong>${esc(rentMeta.sharingType)}</strong> • <strong>${esc(d.foodPreference)}</strong> → <strong style="color:#4F46E5;font-size:0.96rem;">${formatInr(rentMeta.monthlyRent)}/mo</strong> <span style="font-size:0.74rem;color:#64748B;">(${esc(rentMeta.rentConfigReference)})</span>`
                : `<span style="color:#B45309;font-weight:600;">Select a Vacant bed below to lock rate.</span>`
              }
            </div>
          </div>
        </div>

        <div style="margin-top:8px;margin-bottom:14px;">
          <div style="font-weight:700;font-size:0.9rem;color:#0F172A;margin-bottom:4px;">
            Individual Tenant Food Preference <span style="color:#EF4444;">*</span>
            <span style="font-weight:500;font-size:0.78rem;color:#64748B;margin-left:6px;">(Independent per tenant — Roommates can have different food preferences)</span>
          </div>
          <div class="pg-food-options-grid">${foodOptionsHtml}</div>
        </div>

        <div style="margin-top:8px;">
          <div style="font-weight:700;font-size:0.9rem;color:#0F172A;margin-bottom:4px;">Select a Vacant Bed in ${esc(selectedRoom ? `Room ${selectedRoom.roomNumber}` : 'Room')} <span style="color:#EF4444;">*</span></div>
          <div style="font-size:0.8rem;color:#64748B;margin-bottom:6px;">Occupied and Inactive beds are locked and cannot be double-allocated.</div>
          ${bedsGridHtml}
        </div>
      `;
    } else if (step === 2) {
      const idSpec = typeof svc().getIdProofSpec === 'function'
        ? (svc().getIdProofSpec(d.idProofType) || svc().ID_PROOF_SPECS.aadhaar)
        : { label: 'Aadhaar Card', digitsOnly: true, uppercase: false, placeholder: 'e.g. 123456789012', helperText: 'Aadhaar: Exactly 12 digits (digits only), e.g. 123456789012' };

      const getStep2FieldUiState = (field) => {
        const touched = Boolean(_pgTenantUiState.regTouched[field]) || Boolean(_pgTenantUiState.regStep2SubmitAttempted);
        const res = validateStep2Field(field, d);
        if (!touched) return { inputCls: '', msgHtml: '' };
        if (!res.valid) {
          return {
            inputCls: 'pg-field-invalid',
            msgHtml: `<div class="pg-field-msg pg-field-msg-error">${esc(res.error)}</div>`
          };
        }
        return {
          inputCls: 'pg-field-valid',
          msgHtml: res.validHint ? `<div class="pg-field-msg pg-field-msg-valid">${esc(res.validHint)}</div>` : ''
        };
      };

      const uiName = getStep2FieldUiState('name');
      const uiMobile = getStep2FieldUiState('mobile');
      const uiGender = getStep2FieldUiState('gender');
      const uiEmail = getStep2FieldUiState('email');
      const uiOcc = getStep2FieldUiState('occupation');
      const uiEmerg = getStep2FieldUiState('emergencyContact');
      const uiAddr = getStep2FieldUiState('currentAddress');
      const uiIdType = getStep2FieldUiState('idProofType');
      const uiDoc = getStep2FieldUiState('documentNumber');
      const uiPwd = getStep2FieldUiState('temporaryPassword');

      stepBodyHtml = `
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="pgRegName">Full Name <span style="color:#EF4444;">*</span></label>
            <input type="text" id="pgRegName" class="form-control ${uiName.inputCls}" placeholder="e.g. Rohan Verma" value="${esc(d.name)}"
              oninput="handlePgRegFieldInput('name')" onblur="handlePgRegFieldBlur('name')" required>
            <div id="pgRegErr_name">${uiName.msgHtml}</div>
          </div>
          <div class="form-group">
            <label class="form-label" for="pgRegMobile">Mobile Number (10 digits) <span style="color:#EF4444;">*</span></label>
            <input type="tel" id="pgRegMobile" class="form-control ${uiMobile.inputCls}" inputmode="numeric" placeholder="Enter 10 digits e.g. 9876543210" value="${esc(d.mobile)}"
              oninput="handlePgRegFieldInput('mobile')" onblur="handlePgRegFieldBlur('mobile')" required>
            <small style="color:#64748B;font-size:0.74rem;display:block;margin-top:3px;">Used as Rentora Tenant App Login ID (digits only, no spaces/symbols, no OTP required).</small>
            <div id="pgRegErr_mobile">${uiMobile.msgHtml}</div>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="pgRegGender">Gender <span style="color:#EF4444;">*</span></label>
            <select id="pgRegGender" class="form-control ${uiGender.inputCls}" onchange="handlePgRegFieldBlur('gender')" required>
              <option value="Male" ${d.gender === 'Male' ? 'selected' : ''}>Male</option>
              <option value="Female" ${d.gender === 'Female' ? 'selected' : ''}>Female</option>
              <option value="Other" ${d.gender === 'Other' ? 'selected' : ''}>Other</option>
            </select>
            <div id="pgRegErr_gender">${uiGender.msgHtml}</div>
          </div>
          <div class="form-group">
            <label class="form-label" for="pgRegEmail">Gmail / Email <span style="color:#EF4444;">*</span></label>
            <input type="email" id="pgRegEmail" class="form-control ${uiEmail.inputCls}" placeholder="user@gmail.com, @yahoo.com, or @zoho.com" value="${esc(d.email)}"
              oninput="handlePgRegFieldInput('email')" onblur="handlePgRegFieldBlur('email')" required>
            <small style="color:#64748B;font-size:0.74rem;display:block;margin-top:3px;">Allowed domains: gmail.com, yahoo.com, zoho.com (No OTP verification).</small>
            <div id="pgRegErr_email">${uiEmail.msgHtml}</div>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="pgRegOccupation">Occupation <span style="color:#EF4444;">*</span></label>
            <div class="pg-combobox-wrap" id="pgRegOccupationComboWrap">
              <div class="pg-combobox-input-row">
                <input type="text" id="pgRegOccupation" class="form-control ${uiOcc.inputCls}"
                  role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="pgRegOccupationDropdown"
                  autocomplete="off" placeholder="Search or type custom occupation..." value="${esc(d.occupation)}"
                  onfocus="openPgOccDropdown()" oninput="filterPgOccDropdown(this.value)"
                  onkeydown="handlePgOccKeydown(event)" onblur="handlePgOccBlur()" required>
                <button type="button" class="pg-combobox-toggle" aria-label="Toggle occupation suggestions" onmousedown="event.preventDefault()" onclick="togglePgOccDropdown()">▾</button>
              </div>
              <div id="pgRegOccupationDropdown" class="pg-combobox-dropdown" role="listbox" style="display:none;"></div>
            </div>
            <small style="color:#64748B;font-size:0.74rem;display:block;margin-top:3px;">Search list or type any custom occupation.</small>
            <div id="pgRegErr_occupation">${uiOcc.msgHtml}</div>
          </div>
          <div class="form-group">
            <label class="form-label" for="pgRegTotalMembers">Total Family Members</label>
            <input type="number" id="pgRegTotalMembers" class="form-control" min="1" step="1" value="${esc(d.totalMembers)}">
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="pgRegEmergencyContact">Emergency Contact <span style="color:#EF4444;">*</span></label>
            <input type="text" id="pgRegEmergencyContact" class="form-control ${uiEmerg.inputCls}" placeholder="Parent / Guardian phone" value="${esc(d.emergencyContact)}"
              oninput="handlePgRegFieldInput('emergencyContact')" onblur="handlePgRegFieldBlur('emergencyContact')" required>
            <div id="pgRegErr_emergencyContact">${uiEmerg.msgHtml}</div>
          </div>
          <div class="form-group">
            <label class="form-label" for="pgRegCurrentAddress">Current Address <span style="color:#EF4444;">*</span></label>
            <input type="text" id="pgRegCurrentAddress" class="form-control ${uiAddr.inputCls}" placeholder="Home town / permanent residential address" value="${esc(d.currentAddress)}"
              oninput="handlePgRegFieldInput('currentAddress')" onblur="handlePgRegFieldBlur('currentAddress')" required>
            <div id="pgRegErr_currentAddress">${uiAddr.msgHtml}</div>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="pgRegIdProofType">ID Proof Type <span style="color:#EF4444;">*</span></label>
            <select id="pgRegIdProofType" class="form-control ${uiIdType.inputCls}" onchange="handlePgRegIdTypeChange(this.value)" required>
              ${['Aadhaar Card', 'PAN Card', 'Voter ID', 'Passport', 'Other'].map(opt =>
                `<option value="${opt}" ${d.idProofType === opt ? 'selected' : ''}>${opt === 'Passport' ? 'Indian Passport' : opt}</option>`
              ).join('')}
            </select>
            <div id="pgRegErr_idProofType">${uiIdType.msgHtml}</div>
          </div>
          <div class="form-group">
            <label class="form-label" for="pgRegDocumentNumber">ID Proof Number <span style="color:#EF4444;">*</span></label>
            <input type="text" id="pgRegDocumentNumber" class="form-control ${uiDoc.inputCls}"
              inputmode="${idSpec.digitsOnly ? 'numeric' : 'text'}"
              placeholder="${esc(idSpec.placeholder)}" value="${esc(d.documentNumber)}"
              oninput="handlePgRegDocNumberInput(this)" onblur="handlePgRegFieldBlur('documentNumber')" required>
            <small id="pgRegDocFormatHelper" style="color:#64748B;font-size:0.74rem;display:block;margin-top:3px;">${esc(idSpec.helperText)}</small>
            <div id="pgRegErr_documentNumber">${uiDoc.msgHtml}</div>
          </div>
        </div>

        <div class="pg-payment-box" style="margin-top:8px;">
          <div class="pg-payment-box-header">
            <div class="pg-payment-box-title">Rentora Tenant App Login Account</div>
            <label style="display:flex;align-items:center;gap:8px;font-size:0.84rem;font-weight:700;cursor:pointer;">
              <input type="checkbox" id="pgRegCreateLogin" ${d.createTenantLogin ? 'checked' : ''} onchange="togglePgRegCreateLogin(this.checked)">
              Enable Tenant App Login
            </label>
          </div>
          <div style="font-size:0.82rem;color:#475569;margin-bottom:10px;">
            Uses Rentora's existing Tenant App authentication (<code>&lt;mobile&gt;@tenant.rentora.app</code>). If an owner-scoped account already exists for this mobile, Rentora reuses &amp; links it without creating a duplicate account. New accounts enforce first-login password change.
          </div>
          <div id="pgRegTempPassWrap" style="${d.createTenantLogin ? '' : 'display:none;'}">
            <label class="form-label" for="pgRegTempPassword">Temporary Password (Shown once after creation, never saved to Firestore)</label>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <input type="text" id="pgRegTempPassword" class="form-control ${uiPwd.inputCls}" style="flex:1;min-width:190px;font-family:monospace;" value="${esc(d.temporaryPassword)}"
                oninput="handlePgRegFieldInput('temporaryPassword')" onblur="handlePgRegFieldBlur('temporaryPassword')">
              <button type="button" class="pg-btn pg-btn-secondary" onclick="generatePgRegTempPassword()">Generate New Password</button>
            </div>
            <div id="pgRegErr_temporaryPassword">${uiPwd.msgHtml}</div>
          </div>
        </div>
      `;
    } else if (step === 3) {
      const advCalc = svc().computePaymentSectionState(d.advanceDueAmount, d.advancePaidAmount, d.advanceStatus);
      const depCalc = svc().computePaymentSectionState(d.securityDepositAmount, d.securityDepositPaidAmount, d.securityDepositStatus);
      const advIsCash = d.advanceMethod === 'Cash';
      const advIsUpi = d.advanceMethod === 'UPI';
      const depIsCash = d.securityDepositMethod === 'Cash';
      const depIsUpi = d.securityDepositMethod === 'UPI';

      stepBodyHtml = `
        <div class="form-row" style="margin-bottom:14px;">
          <div class="form-group">
            <label class="form-label" for="pgRegMonthlyRent">Auto-Calculated Monthly Rent (₹) <span style="color:#EF4444;">*</span></label>
            <input type="number" id="pgRegMonthlyRent" class="form-control" min="0" step="1" value="${esc(d.monthlyRent)}" ${d.isLegacyFallback ? '' : 'readonly'}>
            <small style="color:#64748B;font-size:0.74rem;">${esc(d.sharingType)} • ${esc(d.foodPreference)} (${esc(d.rentConfigReference)})</small>
          </div>
          <div class="form-group">
            <label class="form-label">Separation &amp; Payment Rules</label>
            <div style="padding:10px 12px;border-radius:10px;background:#EEF2FF;color:#3730A3;font-size:0.8rem;font-weight:600;">
              Advance Rent and Security Deposit are saved in separate ledgers. UPI requires a mandatory Transaction ID / UTR.
            </div>
          </div>
        </div>

        <div class="pg-payment-split-grid">
          <div class="pg-payment-box">
            <div class="pg-payment-box-header">
              <div class="pg-payment-box-title">1. Advance Rent</div>
              <span id="pgRegAdvPreviewBadge">${paymentBadgeHtml(advCalc.status)}</span>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="pgRegAdvanceStatus">Advance Rent Status</label>
                <select id="pgRegAdvanceStatus" class="form-control" onchange="syncPgRegPaymentSection('advance', 'status')">
                  <option value="paid" ${d.advanceStatus === 'paid' ? 'selected' : ''}>Paid (Full)</option>
                  <option value="partial" ${d.advanceStatus === 'partial' ? 'selected' : ''}>Partial</option>
                  <option value="unpaid" ${d.advanceStatus === 'unpaid' ? 'selected' : ''}>Unpaid</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="pgRegAdvancePeriod">Rent Period Label</label>
                <input type="text" id="pgRegAdvancePeriod" class="form-control" value="${esc(d.advancePeriod)}">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="pgRegAdvanceDue">Advance Rent Due (₹)</label>
                <input type="number" id="pgRegAdvanceDue" class="form-control" min="0" step="1" value="${esc(d.advanceDueAmount)}" oninput="syncPgRegPaymentSection('advance', 'amount')">
              </div>
              <div class="form-group">
                <label class="form-label" for="pgRegAdvancePaid">Advance Received Now (₹)</label>
                <input type="number" id="pgRegAdvancePaid" class="form-control" min="0" step="1" value="${esc(d.advancePaidAmount)}" oninput="syncPgRegPaymentSection('advance', 'amount')">
              </div>
            </div>
            <div style="font-size:0.82rem;color:#475569;margin-bottom:10px;">
              Remaining Advance Balance: <strong id="pgRegAdvRemainingText">${formatInr(advCalc.remaining)}</strong>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="pgRegAdvanceMethod">Payment Method <span style="color:#EF4444;">*</span></label>
                <select id="pgRegAdvanceMethod" class="form-control" onchange="syncPgRegPaymentSection('advance', 'method')">
                  ${['UPI', 'Cash', 'Bank Transfer', 'Other'].map(m => `<option value="${m}" ${d.advanceMethod === m ? 'selected' : ''}>${m}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="pgRegAdvanceDate">Payment Date</label>
                <input type="date" id="pgRegAdvanceDate" class="form-control" value="${esc(d.advancePaymentDate)}">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group" id="pgRegAdvanceTxnRefWrap" style="${advIsCash ? 'display:none;' : ''}">
                <label class="form-label" id="pgRegAdvanceTxnRefLabel" for="pgRegAdvanceTxnRef">
                  ${advIsUpi ? 'Transaction ID / UTR <span style="color:#EF4444;">*</span>' : (d.advanceMethod === 'Bank Transfer' ? 'Transaction Reference (Optional)' : 'Reference (Optional)')}
                </label>
                <input type="text" id="pgRegAdvanceTxnRef" class="form-control"
                  placeholder="${advIsUpi ? 'Enter mandatory UPI UTR' : 'Optional Reference ID'}"
                  value="${esc(advIsCash ? '' : d.advanceTxnRef)}">
              </div>
              <div class="form-group" style="${advIsCash ? 'grid-column:1/-1;' : ''}">
                <label class="form-label" for="pgRegAdvanceNotes">Notes (Optional)</label>
                <input type="text" id="pgRegAdvanceNotes" class="form-control" placeholder="Remark" value="${esc(d.advanceNotes)}">
              </div>
            </div>
          </div>

          <div class="pg-payment-box">
            <div class="pg-payment-box-header">
              <div class="pg-payment-box-title">2. Security Deposit</div>
              <span id="pgRegDepPreviewBadge">${paymentBadgeHtml(depCalc.status)}</span>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="pgRegDepositStatus">Deposit Status</label>
                <select id="pgRegDepositStatus" class="form-control" onchange="syncPgRegPaymentSection('deposit', 'status')">
                  <option value="paid" ${d.securityDepositStatus === 'paid' ? 'selected' : ''}>Paid (Full)</option>
                  <option value="partial" ${d.securityDepositStatus === 'partial' ? 'selected' : ''}>Partial</option>
                  <option value="unpaid" ${d.securityDepositStatus === 'unpaid' ? 'selected' : ''}>Unpaid</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="pgRegDepositRefundable">Refund Policy</label>
                <select id="pgRegDepositRefundable" class="form-control">
                  <option value="refundable" ${d.securityDepositRefundable !== false ? 'selected' : ''}>Refundable Deposit</option>
                  <option value="non_refundable" ${d.securityDepositRefundable === false ? 'selected' : ''}>Non-Refundable</option>
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="pgRegDepositDue">Security Deposit Due (₹)</label>
                <input type="number" id="pgRegDepositDue" class="form-control" min="0" step="1" value="${esc(d.securityDepositAmount)}" oninput="syncPgRegPaymentSection('deposit', 'amount')">
              </div>
              <div class="form-group">
                <label class="form-label" for="pgRegDepositPaid">Deposit Received Now (₹)</label>
                <input type="number" id="pgRegDepositPaid" class="form-control" min="0" step="1" value="${esc(d.securityDepositPaidAmount)}" oninput="syncPgRegPaymentSection('deposit', 'amount')">
              </div>
            </div>
            <div style="font-size:0.82rem;color:#475569;margin-bottom:10px;">
              Remaining Deposit Balance: <strong id="pgRegDepRemainingText">${formatInr(depCalc.remaining)}</strong>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="pgRegDepositMethod">Payment Method <span style="color:#EF4444;">*</span></label>
                <select id="pgRegDepositMethod" class="form-control" onchange="syncPgRegPaymentSection('deposit', 'method')">
                  ${['UPI', 'Cash', 'Bank Transfer', 'Other'].map(m => `<option value="${m}" ${d.securityDepositMethod === m ? 'selected' : ''}>${m}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="pgRegDepositDate">Payment Date</label>
                <input type="date" id="pgRegDepositDate" class="form-control" value="${esc(d.securityDepositPaymentDate)}">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group" id="pgRegDepositTxnRefWrap" style="${depIsCash ? 'display:none;' : ''}">
                <label class="form-label" id="pgRegDepositTxnRefLabel" for="pgRegDepositTxnRef">
                  ${depIsUpi ? 'Transaction ID / UTR <span style="color:#EF4444;">*</span>' : (d.securityDepositMethod === 'Bank Transfer' ? 'Transaction Reference (Optional)' : 'Reference (Optional)')}
                </label>
                <input type="text" id="pgRegDepositTxnRef" class="form-control"
                  placeholder="${depIsUpi ? 'Enter mandatory UPI UTR' : 'Optional Reference ID'}"
                  value="${esc(depIsCash ? '' : d.securityDepositTxnRef)}">
              </div>
              <div class="form-group" style="${depIsCash ? 'grid-column:1/-1;' : ''}">
                <label class="form-label" for="pgRegDepositNotes">Deposit Notes (Optional)</label>
                <input type="text" id="pgRegDepositNotes" class="form-control" placeholder="e.g. Refundable against key & room inspection" value="${esc(d.securityDepositNotes)}">
              </div>
            </div>
          </div>
        </div>
      `;
    } else {
      const advCalc = svc().computePaymentSectionState(d.advanceDueAmount, d.advancePaidAmount, d.advanceStatus);
      const depCalc = svc().computePaymentSectionState(d.securityDepositAmount, d.securityDepositPaidAmount, d.securityDepositStatus);
      const totalCollectedNow = advCalc.received + depCalc.received;
      const totalOutstanding = advCalc.remaining + depCalc.remaining;
      const normalizedMobile = typeof svc().normalizeIndianMobile === 'function'
        ? (() => { try { return svc().normalizeIndianMobile(d.mobile); } catch (_) { return d.mobile; } })()
        : d.mobile;

      stepBodyHtml = `
        <div class="pg-summary-banner">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;">
            <div>
              <div style="font-size:0.8rem;opacity:0.88;text-transform:uppercase;letter-spacing:0.06em;">Final Allocation &amp; Payment Summary</div>
              <div style="font-family:var(--font-heading);font-size:1.3rem;font-weight:800;margin-top:4px;">${esc(d.name)} • +91 ${esc(normalizedMobile)}</div>
              <div style="font-size:0.86rem;opacity:0.92;margin-top:4px;">
                ${esc(selectedPg ? selectedPg.name : 'PG')} • Room ${esc(selectedRoom ? selectedRoom.roomNumber : '—')} (${esc(selectedRoom ? selectedRoom.floor : '')} • ${esc(d.sharingType || '')}) • <strong>${esc(selectedBed ? selectedBed.bedNumber : 'Bed')}</strong> • <strong>${esc(d.foodPreference)}</strong>
              </div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:0.78rem;opacity:0.85;">Total Collected Today</div>
              <div style="font-family:var(--font-heading);font-size:1.6rem;font-weight:800;">${formatInr(totalCollectedNow)}</div>
            </div>
          </div>
          <div class="pg-summary-metrics">
            <div class="pg-summary-metric">
              <div class="pg-summary-metric-lbl">Applicable Monthly Rent</div>
              <div class="pg-summary-metric-val">${formatInr(d.monthlyRent)} <span style="font-size:0.74rem;color:#64748B;font-weight:600;">(${esc(d.foodPreference)})</span></div>
            </div>
            <div class="pg-summary-metric">
              <div class="pg-summary-metric-lbl">Advance Rent Paid / Due</div>
              <div class="pg-summary-metric-val">${formatInr(advCalc.received)} / ${formatInr(advCalc.due)} (${esc(advCalc.status)})</div>
            </div>
            <div class="pg-summary-metric">
              <div class="pg-summary-metric-lbl">Security Deposit Paid / Due</div>
              <div class="pg-summary-metric-val">${formatInr(depCalc.received)} / ${formatInr(depCalc.due)} (${esc(depCalc.status)})</div>
            </div>
            <div class="pg-summary-metric">
              <div class="pg-summary-metric-lbl">Remaining Balance After Entry</div>
              <div class="pg-summary-metric-val">${formatInr(totalOutstanding)}</div>
            </div>
          </div>
        </div>

        <div class="pg-profile-grid" style="margin-top:16px;">
          <div class="pg-profile-section">
            <div class="pg-card-title" style="margin-bottom:10px;">Tenant &amp; Login Account Summary</div>
            <div class="pg-profile-kv-grid">
              <div class="pg-profile-kv"><span>Full Name</span><strong>${esc(d.name)}</strong></div>
              <div class="pg-profile-kv"><span>Mobile (Login ID)</span><strong>${esc(normalizedMobile)}</strong></div>
              <div class="pg-profile-kv"><span>Gmail / Email</span><strong>${esc(d.email)}</strong></div>
              <div class="pg-profile-kv"><span>Occupation / Emergency</span><strong>${esc(d.occupation)} • ${esc(d.emergencyContact)}</strong></div>
              <div class="pg-profile-kv"><span>Current Address</span><strong>${esc(d.currentAddress)}</strong></div>
              <div class="pg-profile-kv"><span>ID Proof</span><strong>${esc(d.idProofType)} (${esc(d.documentNumber)})</strong></div>
              <div class="pg-profile-kv"><span>Food &amp; Rent Ref</span><strong>${esc(d.foodPreference)} • ${esc(d.rentConfigReference)}</strong></div>
              <div class="pg-profile-kv"><span>Tenant App Login</span><strong>${d.createTenantLogin ? `${esc(normalizedMobile)}@tenant.rentora.app` : 'Disabled'}</strong></div>
            </div>
          </div>
          <div class="pg-profile-section">
            <div class="pg-card-title" style="margin-bottom:10px;">Separated Payment Breakdown</div>
            <div class="pg-profile-kv-grid">
              <div class="pg-profile-kv"><span>Advance Period</span><strong>${esc(d.advancePeriod || 'First Month Advance')}</strong></div>
              <div class="pg-profile-kv"><span>Advance Method / UTR</span><strong>${esc(d.advanceMethod)}${d.advanceTxnRef ? ` • ${esc(d.advanceTxnRef)}` : ''}</strong></div>
              <div class="pg-profile-kv"><span>Advance Remaining</span><strong>${formatInr(advCalc.remaining)}</strong></div>
              <div class="pg-profile-kv"><span>Deposit Refund Policy</span><strong>${d.securityDepositRefundable === false ? 'Non-Refundable' : 'Refundable'}</strong></div>
              <div class="pg-profile-kv"><span>Deposit Method / UTR</span><strong>${esc(d.securityDepositMethod)}${d.securityDepositTxnRef ? ` • ${esc(d.securityDepositTxnRef)}` : ''}</strong></div>
              <div class="pg-profile-kv"><span>Deposit Remaining</span><strong>${formatInr(depCalc.remaining)}</strong></div>
            </div>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="pg-panel-header">
        <div>
          <div class="pg-panel-title">Register PG Tenant &amp; Allocate Bed</div>
          <div class="pg-panel-sub">Atomic PG → Room → Vacant Bed allocation with Advance Rent, Security Deposit &amp; Rentora Tenant App Login.</div>
        </div>
        <button type="button" class="pg-btn pg-btn-secondary" onclick="cancelPgTenantRegistration()">← Back to Tenant Directory</button>
      </div>

      <div class="pg-card">
        <div class="pg-stepper">${stepperHtml}</div>
        ${errorBanner}
        <div>${stepBodyHtml}</div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:20px;padding-top:16px;border-top:1px solid #E2E8F0;flex-wrap:wrap;">
          <div>
            ${step > 1 ? `<button type="button" class="pg-btn pg-btn-secondary" onclick="prevPgRegStep()">← Previous Step</button>` : ''}
          </div>
          <div style="display:flex;gap:10px;">
            <button type="button" class="pg-btn pg-btn-secondary" onclick="cancelPgTenantRegistration()">Cancel</button>
            ${step < 4
              ? `<button type="button" class="pg-btn pg-btn-primary" onclick="nextPgRegStep()">Continue to Step ${step + 1} →</button>`
              : `<button type="button" id="pgRegConfirmBtn" class="pg-btn pg-btn-primary" onclick="submitPgTenantRegistration()">✓ Confirm Allocation &amp; Register Tenant</button>`
            }
          </div>
        </div>
      </div>
    `;
  }

  window.openPgTenantRegistrationFlow = function (prefillPgId, prefillRoomId, prefillBedId) {
    _pgTenantUiState.mode = 'register';
    _pgTenantUiState.regStep = 1;
    _pgTenantUiState.regTouched = {};
    _pgTenantUiState.regStep2SubmitAttempted = false;
    _pgTenantUiState._occOpen = false;
    _pgTenantUiState._occHighlightIdx = -1;
    _pgTenantUiState.regDraft = createEmptyRegDraft(prefillPgId, prefillRoomId, prefillBedId);
    if (svc().state.activeRoute !== 'tenants') {
      window.navigatePgRoute('tenants');
      return;
    }
    renderPgTenantsPanel();
  };

  const STEP2_FIELD_DOM_MAP = {
    name: 'pgRegName',
    mobile: 'pgRegMobile',
    email: 'pgRegEmail',
    gender: 'pgRegGender',
    occupation: 'pgRegOccupation',
    emergencyContact: 'pgRegEmergencyContact',
    currentAddress: 'pgRegCurrentAddress',
    idProofType: 'pgRegIdProofType',
    documentNumber: 'pgRegDocumentNumber',
    temporaryPassword: 'pgRegTempPassword'
  };

  function validateStep2Field(field, d) {
    if (!d) return { valid: false, error: 'Missing registration draft.' };
    try {
      if (field === 'name') {
        if (!String(d.name || '').trim()) throw new Error('Tenant Full Name is required.');
        return { valid: true };
      }
      if (field === 'mobile') {
        svc().normalizeIndianMobile(d.mobile);
        return { valid: true, validHint: '✓ Valid 10-digit mobile number' };
      }
      if (field === 'email') {
        const cleaned = svc().validateRequiredEmail(d.email);
        return { valid: true, validHint: `✓ Valid email (${cleaned.split('@')[1]})` };
      }
      if (field === 'gender') {
        if (!['Male', 'Female', 'Other'].includes(d.gender)) throw new Error('Gender is required.');
        return { valid: true };
      }
      if (field === 'occupation') {
        if (!String(d.occupation || '').trim()) throw new Error('Occupation is required. Search or type a custom occupation.');
        return { valid: true };
      }
      if (field === 'emergencyContact') {
        if (!String(d.emergencyContact || '').trim()) throw new Error('Emergency Contact is required.');
        return { valid: true };
      }
      if (field === 'currentAddress') {
        if (!String(d.currentAddress || '').trim()) throw new Error('Current Address is required.');
        return { valid: true };
      }
      if (field === 'idProofType') {
        if (!svc().getIdProofSpec(d.idProofType)) throw new Error('ID Proof Type is required.');
        return { valid: true };
      }
      if (field === 'documentNumber') {
        const res = svc().validateIdProofNumber(d.idProofType, d.documentNumber);
        return { valid: true, validHint: `✓ Valid ${res.spec.label} format` };
      }
      if (field === 'temporaryPassword') {
        if (d.createTenantLogin && String(d.temporaryPassword || '').trim().length < 6) {
          throw new Error('Temporary password must be at least 6 characters.');
        }
        return { valid: true };
      }
    } catch (err) {
      return { valid: false, error: err.message };
    }
    return { valid: true };
  }

  function refreshStep2FieldUi(field, allowImmediateValidOnType) {
    const d = _pgTenantUiState.regDraft;
    if (!d) return;
    const domId = STEP2_FIELD_DOM_MAP[field];
    const el = domId ? document.getElementById(domId) : null;
    const msgEl = document.getElementById(`pgRegErr_${field}`);
    if (!el && !msgEl) return;

    const isTouched = Boolean(_pgTenantUiState.regTouched[field]) || Boolean(_pgTenantUiState.regStep2SubmitAttempted);
    const res = validateStep2Field(field, d);

    // Show immediate green state once a valid full entry is typed even before blur; clear red error immediately
    if (res.valid && (isTouched || (allowImmediateValidOnType && el && String(el.value || '').length > 0))) {
      if (el) {
        el.classList.remove('pg-field-invalid');
        el.classList.add('pg-field-valid');
      }
      if (msgEl) {
        msgEl.innerHTML = res.validHint
          ? `<div class="pg-field-msg pg-field-msg-valid">${esc(res.validHint)}</div>`
          : '';
      }
      const bannerEl = document.getElementById('pgRegStepErrorBanner');
      if (bannerEl) {
        const allOk = Object.keys(STEP2_FIELD_DOM_MAP).every(k => validateStep2Field(k, d).valid);
        if (allOk) {
          d.stepError = '';
          bannerEl.style.display = 'none';
          bannerEl.textContent = '';
        }
      }
      return;
    }

    if (!isTouched) {
      if (el) {
        el.classList.remove('pg-field-invalid');
        el.classList.remove('pg-field-valid');
      }
      if (msgEl) msgEl.innerHTML = '';
      return;
    }

    if (el) {
      el.classList.remove('pg-field-valid');
      el.classList.add('pg-field-invalid');
    }
    if (msgEl) {
      msgEl.innerHTML = `<div class="pg-field-msg pg-field-msg-error">${esc(res.error)}</div>`;
    }
  }

  window.handlePgRegFieldInput = function (field) {
    captureRegDraftFromDom();
    refreshStep2FieldUi(field, true);
  };

  window.handlePgRegFieldBlur = function (field) {
    captureRegDraftFromDom();
    _pgTenantUiState.regTouched[field] = true;
    refreshStep2FieldUi(field, true);
  };

  window.handlePgRegDocNumberInput = function (inputEl) {
    const d = _pgTenantUiState.regDraft;
    if (!d || !inputEl) return;
    const spec = svc().getIdProofSpec(d.idProofType);
    if (spec && spec.uppercase) {
      const start = inputEl.selectionStart;
      const end = inputEl.selectionEnd;
      const upper = inputEl.value.toUpperCase();
      if (inputEl.value !== upper) {
        inputEl.value = upper;
        try { inputEl.setSelectionRange(start, end); } catch (_) {}
      }
    }
    captureRegDraftFromDom();
    refreshStep2FieldUi('documentNumber', true);
  };

  window.handlePgRegIdTypeChange = function (nextType) {
    const d = _pgTenantUiState.regDraft;
    if (!d) return;
    d.idProofType = nextType;
    _pgTenantUiState.regTouched.idProofType = true;

    const spec = svc().getIdProofSpec(nextType) || svc().ID_PROOF_SPECS.aadhaar;
    const docEl = document.getElementById('pgRegDocumentNumber');
    const helperEl = document.getElementById('pgRegDocFormatHelper');

    if (docEl) {
      docEl.placeholder = spec.placeholder;
      docEl.inputMode = spec.digitsOnly ? 'numeric' : 'text';
      if (spec.uppercase && docEl.value) {
        docEl.value = docEl.value.toUpperCase();
      }
      d.documentNumber = docEl.value;
    }
    if (helperEl) {
      helperEl.textContent = spec.helperText;
    }
    // If the user already entered a value before switching ID Proof Type, immediately revalidate it against the new format
    if (String(d.documentNumber || '').length > 0) {
      _pgTenantUiState.regTouched.documentNumber = true;
    }
    refreshStep2FieldUi('idProofType', true);
    refreshStep2FieldUi('documentNumber', true);
  };

  // Searchable + Editable Occupation Combobox
  function getFilteredOccupations(queryText) {
    const suggestions = Array.isArray(svc().PG_OCCUPATION_SUGGESTIONS)
      ? svc().PG_OCCUPATION_SUGGESTIONS
      : ['Student', 'Business', 'Teacher', 'Private Job', 'Government Job', 'Farmer', 'Self Employed', 'Homemaker', 'Retired', 'Other'];
    const q = String(queryText || '').trim().toLowerCase();
    if (!q) return suggestions.slice();
    return suggestions.filter(opt => opt.toLowerCase().includes(q));
  }

  function renderPgOccDropdownList(queryText) {
    const listEl = document.getElementById('pgRegOccupationDropdown');
    const inpEl = document.getElementById('pgRegOccupation');
    if (!listEl) return;

    const rawVal = String(queryText != null ? queryText : (inpEl ? inpEl.value : '')).trim();
    const matches = getFilteredOccupations(rawVal);
    const hasExact = rawVal && matches.some(m => m.toLowerCase() === rawVal.toLowerCase());
    const items = matches.map(m => ({ label: m, value: m, isCustom: false }));
    if (rawVal && !hasExact) {
      items.push({ label: `Use custom: "${rawVal}"`, value: rawVal, isCustom: true });
    }

    if (items.length === 0) {
      listEl.innerHTML = `<div class="pg-combobox-empty">Type any custom occupation</div>`;
      return;
    }

    if (_pgTenantUiState._occHighlightIdx >= items.length) {
      _pgTenantUiState._occHighlightIdx = items.length - 1;
    }

    listEl.innerHTML = items.map((it, idx) => `
      <div class="pg-combobox-option ${idx === _pgTenantUiState._occHighlightIdx ? 'active' : ''} ${it.isCustom ? 'custom' : ''}"
        role="option" data-occ-val="${esc(it.value)}"
        onmousedown="event.preventDefault(); selectPgOccOption(this.dataset.occVal)">
        ${esc(it.label)}
      </div>
    `).join('');
  }

  window.openPgOccDropdown = function () {
    const listEl = document.getElementById('pgRegOccupationDropdown');
    const inpEl = document.getElementById('pgRegOccupation');
    if (!listEl) return;
    _pgTenantUiState._occOpen = true;
    _pgTenantUiState._occHighlightIdx = -1;
    renderPgOccDropdownList('');
    listEl.style.display = 'block';
    if (inpEl) inpEl.setAttribute('aria-expanded', 'true');
  };

  window.togglePgOccDropdown = function () {
    const listEl = document.getElementById('pgRegOccupationDropdown');
    if (!listEl) return;
    if (_pgTenantUiState._occOpen && listEl.style.display !== 'none') {
      window.closePgOccDropdown();
    } else {
      window.openPgOccDropdown();
    }
  };

  window.closePgOccDropdown = function () {
    const listEl = document.getElementById('pgRegOccupationDropdown');
    const inpEl = document.getElementById('pgRegOccupation');
    _pgTenantUiState._occOpen = false;
    _pgTenantUiState._occHighlightIdx = -1;
    if (listEl) listEl.style.display = 'none';
    if (inpEl) inpEl.setAttribute('aria-expanded', 'false');
  };

  window.filterPgOccDropdown = function (text) {
    captureRegDraftFromDom();
    const listEl = document.getElementById('pgRegOccupationDropdown');
    const inpEl = document.getElementById('pgRegOccupation');
    _pgTenantUiState._occOpen = true;
    _pgTenantUiState._occHighlightIdx = -1;
    if (listEl) {
      renderPgOccDropdownList(text);
      listEl.style.display = 'block';
    }
    if (inpEl) inpEl.setAttribute('aria-expanded', 'true');
    refreshStep2FieldUi('occupation', true);
  };

  window.selectPgOccOption = function (val) {
    const inpEl = document.getElementById('pgRegOccupation');
    if (inpEl) inpEl.value = val;
    if (_pgTenantUiState.regDraft) _pgTenantUiState.regDraft.occupation = String(val || '').trim();
    _pgTenantUiState.regTouched.occupation = true;
    window.closePgOccDropdown();
    refreshStep2FieldUi('occupation', true);
  };

  window.handlePgOccBlur = function () {
    setTimeout(() => {
      window.closePgOccDropdown();
      window.handlePgRegFieldBlur('occupation');
    }, 120);
  };

  window.handlePgOccKeydown = function (e) {
    const listEl = document.getElementById('pgRegOccupationDropdown');
    const options = listEl ? Array.from(listEl.querySelectorAll('.pg-combobox-option')) : [];
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!_pgTenantUiState._occOpen) {
        window.openPgOccDropdown();
      } else if (options.length > 0) {
        _pgTenantUiState._occHighlightIdx = (_pgTenantUiState._occHighlightIdx + 1) % options.length;
        renderPgOccDropdownList(e.target.value);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (options.length > 0) {
        _pgTenantUiState._occHighlightIdx = (_pgTenantUiState._occHighlightIdx - 1 + options.length) % options.length;
        renderPgOccDropdownList(e.target.value);
      }
    } else if (e.key === 'Enter') {
      if (_pgTenantUiState._occOpen && options.length > 0 && _pgTenantUiState._occHighlightIdx >= 0) {
        e.preventDefault();
        const chosen = options[_pgTenantUiState._occHighlightIdx];
        if (chosen) window.selectPgOccOption(chosen.dataset.occVal);
      } else if (_pgTenantUiState._occOpen) {
        window.closePgOccDropdown();
      }
    } else if (e.key === 'Escape') {
      window.closePgOccDropdown();
    }
  };

  window.cancelPgTenantRegistration = function () {
    _pgTenantUiState.mode = 'list';
    _pgTenantUiState.regDraft = null;
    renderPgTenantsPanel();
  };

  window.selectPgRegProperty = function (pgId) {
    captureRegDraftFromDom();
    const d = _pgTenantUiState.regDraft;
    d.pgId = pgId;
    d.stepError = '';
    const rooms = (svc().state.pgRooms || []).filter(r => r.pgId === pgId);
    d.roomId = rooms[0] ? rooms[0].id : '';
    const firstVacant = (svc().state.pgBeds || []).find(b => b.roomId === d.roomId && b.status === 'vacant' && !b.currentTenantId);
    d.bedId = firstVacant ? firstVacant.id : '';
    applyResolvedRentToDraft(d);
    d.securityDepositAmount = d.monthlyRent;
    d.securityDepositPaidAmount = d.securityDepositStatus === 'unpaid' ? 0 : d.monthlyRent;
    renderPgTenantsPanel();
  };

  window.selectPgRegRoom = function (roomId) {
    captureRegDraftFromDom();
    const d = _pgTenantUiState.regDraft;
    d.roomId = roomId;
    d.stepError = '';
    const firstVacant = (svc().state.pgBeds || []).find(b => b.roomId === roomId && b.status === 'vacant' && !b.currentTenantId);
    d.bedId = firstVacant ? firstVacant.id : '';
    applyResolvedRentToDraft(d);
    d.securityDepositAmount = d.monthlyRent;
    d.securityDepositPaidAmount = d.securityDepositStatus === 'unpaid' ? 0 : d.monthlyRent;
    renderPgTenantsPanel();
  };

  window.selectPgRegBed = function (bedId) {
    captureRegDraftFromDom();
    const d = _pgTenantUiState.regDraft;
    const bed = (svc().state.pgBeds || []).find(b => b.id === bedId && b.status === 'vacant' && !b.currentTenantId);
    if (!bed) {
      d.stepError = 'Selected bed is no longer vacant. Choose another vacant bed.';
      renderPgTenantsPanel();
      return;
    }
    d.bedId = bed.id;
    d.stepError = '';
    applyResolvedRentToDraft(d);
    d.securityDepositAmount = d.monthlyRent;
    d.securityDepositPaidAmount = d.securityDepositStatus === 'unpaid' ? 0 : d.monthlyRent;
    renderPgTenantsPanel();
  };

  window.selectPgRegFood = function (foodPref) {
    captureRegDraftFromDom();
    const d = _pgTenantUiState.regDraft;
    if (!d) return;
    d.foodPreference = foodPref;
    d.stepError = '';
    applyResolvedRentToDraft(d);
    renderPgTenantsPanel();
  };

  window.togglePgRegCreateLogin = function (enabled) {
    if (_pgTenantUiState.regDraft) {
      _pgTenantUiState.regDraft.createTenantLogin = Boolean(enabled);
    }
    const wrap = document.getElementById('pgRegTempPassWrap');
    if (wrap) wrap.style.display = enabled ? 'block' : 'none';
  };

  window.generatePgRegTempPassword = function () {
    const pwd = typeof svc().generateSecureTempPassword === 'function'
      ? svc().generateSecureTempPassword()
      : 'Rentora@842';
    if (_pgTenantUiState.regDraft) _pgTenantUiState.regDraft.temporaryPassword = pwd;
    const input = document.getElementById('pgRegTempPassword');
    if (input) input.value = pwd;
  };

  window.syncPgRegPaymentSection = function (section, trigger) {
    captureRegDraftFromDom();
    const d = _pgTenantUiState.regDraft;
    if (!d) return;

    const updateMethodFieldUi = (prefix, methodVal) => {
      const wrap = document.getElementById(`${prefix}TxnRefWrap`);
      const lbl = document.getElementById(`${prefix}TxnRefLabel`);
      const inp = document.getElementById(`${prefix}TxnRef`);
      if (!wrap) return;
      if (methodVal === 'Cash') {
        wrap.style.display = 'none';
        if (inp) inp.value = '';
      } else {
        wrap.style.display = '';
        if (lbl) {
          lbl.innerHTML = methodVal === 'UPI'
            ? 'Transaction ID / UTR <span style="color:#EF4444;">*</span>'
            : (methodVal === 'Bank Transfer' ? 'Transaction Reference (Optional)' : 'Reference (Optional)');
        }
        if (inp) {
          inp.placeholder = methodVal === 'UPI' ? 'Enter mandatory UPI UTR' : 'Optional Reference ID';
        }
      }
    };

    if (section === 'advance') {
      if (trigger === 'method') {
        if (d.advanceMethod === 'Cash') d.advanceTxnRef = '';
        updateMethodFieldUi('pgRegAdvance', d.advanceMethod);
      }
      if (trigger === 'status') {
        if (d.advanceStatus === 'paid') {
          d.advancePaidAmount = Number(d.advanceDueAmount || 0);
        } else if (d.advanceStatus === 'unpaid') {
          d.advancePaidAmount = 0;
        } else if (d.advanceStatus === 'partial' && (d.advancePaidAmount <= 0 || d.advancePaidAmount >= d.advanceDueAmount)) {
          d.advancePaidAmount = Math.max(0, Math.round(Number(d.advanceDueAmount || 0) / 2));
        }
        const paidInput = document.getElementById('pgRegAdvancePaid');
        if (paidInput) paidInput.value = d.advancePaidAmount;
      }
      const calc = svc().computePaymentSectionState(d.advanceDueAmount, d.advancePaidAmount, d.advanceStatus);
      d.advanceStatus = calc.status;
      const sel = document.getElementById('pgRegAdvanceStatus');
      if (sel) sel.value = calc.status;
      const rem = document.getElementById('pgRegAdvRemainingText');
      if (rem) rem.textContent = formatInr(calc.remaining);
      const badge = document.getElementById('pgRegAdvPreviewBadge');
      if (badge) badge.innerHTML = paymentBadgeHtml(calc.status);
    } else {
      if (trigger === 'method') {
        if (d.securityDepositMethod === 'Cash') d.securityDepositTxnRef = '';
        updateMethodFieldUi('pgRegDeposit', d.securityDepositMethod);
      }
      if (trigger === 'status') {
        if (d.securityDepositStatus === 'paid') {
          d.securityDepositPaidAmount = Number(d.securityDepositAmount || 0);
        } else if (d.securityDepositStatus === 'unpaid') {
          d.securityDepositPaidAmount = 0;
        } else if (d.securityDepositStatus === 'partial' && (d.securityDepositPaidAmount <= 0 || d.securityDepositPaidAmount >= d.securityDepositAmount)) {
          d.securityDepositPaidAmount = Math.max(0, Math.round(Number(d.securityDepositAmount || 0) / 2));
        }
        const paidInput = document.getElementById('pgRegDepositPaid');
        if (paidInput) paidInput.value = d.securityDepositPaidAmount;
      }
      const calc = svc().computePaymentSectionState(d.securityDepositAmount, d.securityDepositPaidAmount, d.securityDepositStatus);
      d.securityDepositStatus = calc.status;
      const sel = document.getElementById('pgRegDepositStatus');
      if (sel) sel.value = calc.status;
      const rem = document.getElementById('pgRegDepRemainingText');
      if (rem) rem.textContent = formatInr(calc.remaining);
      const badge = document.getElementById('pgRegDepPreviewBadge');
      if (badge) badge.innerHTML = paymentBadgeHtml(calc.status);
    }
  };

  window.prevPgRegStep = function () {
    captureRegDraftFromDom();
    const d = _pgTenantUiState.regDraft;
    if (d) d.stepError = '';
    _pgTenantUiState.regStep = Math.max(1, (_pgTenantUiState.regStep || 1) - 1);
    renderPgTenantsPanel();
  };

  window.nextPgRegStep = function () {
    captureRegDraftFromDom();
    const d = _pgTenantUiState.regDraft;
    const step = _pgTenantUiState.regStep || 1;
    d.stepError = '';

    try {
      if (step === 1) {
        if (!d.pgId) throw new Error('Please select a PG property.');
        if (!d.roomId) throw new Error('Please select a room.');
        if (!d.bedId) throw new Error('Please select a vacant bed.');
        const bed = (svc().state.pgBeds || []).find(b => b.id === d.bedId);
        if (!bed || bed.status !== 'vacant' || bed.currentTenantId) {
          throw new Error('Selected bed is not vacant. Pick an available vacant bed.');
        }
        if (!d.moveInDate) throw new Error('Please choose an Allocation / Move-in Date.');
        applyResolvedRentToDraft(d);
      } else if (step === 2) {
        _pgTenantUiState.regStep2SubmitAttempted = true;
        const fields = ['name', 'mobile', 'email', 'gender', 'occupation', 'emergencyContact', 'currentAddress', 'idProofType', 'documentNumber', 'temporaryPassword'];
        fields.forEach(f => { _pgTenantUiState.regTouched[f] = true; });

        const firstError = fields.map(f => validateStep2Field(f, d)).find(r => !r.valid);
        if (firstError) {
          fields.forEach(f => refreshStep2FieldUi(f, true));
          throw new Error(firstError.error);
        }

        const normalizedMobile = svc().normalizeIndianMobile(d.mobile);
        d.mobile = normalizedMobile;
        d.email = svc().validateRequiredEmail(d.email);
        d.documentNumber = svc().validateIdProofNumber(d.idProofType, d.documentNumber).documentNumber;

        // Check duplicate active PG tenant early before proceeding
        const dup = (svc().state.pgTenants || []).find(t =>
          t.status === 'active' &&
          t.pgId === d.pgId &&
          String(t.mobile || '').replace(/\D/g, '').slice(-10) === normalizedMobile
        );
        if (dup) {
          throw new Error(`Active tenant ${dup.name} with mobile ${normalizedMobile} already exists in this PG (Room ${dup.roomNumber}, ${dup.bedNumber}).`);
        }
      } else if (step === 3) {
        const adv = svc().computePaymentSectionState(d.advanceDueAmount, d.advancePaidAmount, d.advanceStatus);
        const dep = svc().computePaymentSectionState(d.securityDepositAmount, d.securityDepositPaidAmount, d.securityDepositStatus);
        const advValidated = svc().validatePaymentMethodAndRef(d.advanceMethod, d.advanceTxnRef, adv.received, 'Advance Rent');
        const depValidated = svc().validatePaymentMethodAndRef(d.securityDepositMethod, d.securityDepositTxnRef, dep.received, 'Security Deposit');

        d.advanceDueAmount = adv.due;
        d.advancePaidAmount = adv.received;
        d.advanceStatus = adv.status;
        d.advanceMethod = advValidated.paymentMethod;
        d.advanceTxnRef = advValidated.transactionReference || '';

        d.securityDepositAmount = dep.due;
        d.securityDepositPaidAmount = dep.received;
        d.securityDepositStatus = dep.status;
        d.securityDepositMethod = depValidated.paymentMethod;
        d.securityDepositTxnRef = depValidated.transactionReference || '';
      }
      _pgTenantUiState.regStep = Math.min(4, step + 1);
    } catch (err) {
      d.stepError = err.message;
      toast(err.message, 'error');
    }
    renderPgTenantsPanel();
  };

  window.submitPgTenantRegistration = async function () {
    const d = _pgTenantUiState.regDraft;
    if (!d) return;
    const btn = document.getElementById('pgRegConfirmBtn');
    if (btn) { btn.disabled = true; btn.textContent = 'Allocating Bed & Creating Account...'; }
    d.stepError = '';

    try {
      // Re-validate all Step 2 & Step 3 constraints immediately before final submission
      const step2Fields = ['name', 'mobile', 'email', 'gender', 'occupation', 'emergencyContact', 'currentAddress', 'idProofType', 'documentNumber', 'temporaryPassword'];
      const err2 = step2Fields.map(f => validateStep2Field(f, d)).find(r => !r.valid);
      if (err2) throw new Error(err2.error);
      svc().validatePaymentMethodAndRef(d.advanceMethod, d.advanceTxnRef, d.advancePaidAmount, 'Advance Rent');
      svc().validatePaymentMethodAndRef(d.securityDepositMethod, d.securityDepositTxnRef, d.securityDepositPaidAmount, 'Security Deposit');

      const res = await svc().registerPgTenantWithAllocation(d);
      _pgTenantUiState.regDraft = null;
      _pgTenantUiState.mode = 'profile';
      _pgTenantUiState.selectedTenantId = res.tenant.id;
      toast(`Registered ${res.tenant.name} in Room ${res.tenant.roomNumber} (${res.tenant.bedNumber})!`, 'success');
      renderPgTenantsPanel();
      openPgCredentialsModal(res.tenant, res.accountInfo);
    } catch (err) {
      d.stepError = err.message || 'Registration failed';
      toast(d.stepError, 'error');
      renderPgTenantsPanel();
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '✓ Confirm Allocation & Register Tenant'; }
    }
  };

  function credCopyRowHtml(label, value, copyBtnId, valueColor) {
    const valStr = String(value || '').trim();
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:#F8FAFC;border:1px solid #E2E8F0;margin-bottom:8px;">
        <div style="min-width:0;flex:1;">
          <div style="font-size:0.72rem;font-weight:700;color:#64748B;text-transform:uppercase;letter-spacing:0.03em;">${esc(label)}</div>
          <div style="font-family:monospace;font-size:0.95rem;font-weight:700;color:${valueColor || '#0F172A'};word-break:break-all;margin-top:2px;">${esc(valStr)}</div>
        </div>
        ${valStr ? `<button type="button" id="${esc(copyBtnId)}" class="pg-btn pg-btn-secondary" style="padding:5px 11px;font-size:0.76rem;flex-shrink:0;" data-cred="${esc(valStr)}" data-label="${esc(label)}" onclick="copyPgTenantCredentials(this.dataset.cred, this.dataset.label)">Copy</button>` : ''}
      </div>
    `;
  }

  function openPgCredentialsModal(tenant, accountInfo) {
    const body = document.getElementById('modalPgTenantCredentialsBody');
    if (!body) return;

    const currentUser = getCurrentUser();
    const isDemoMode = Boolean(window.__rentoraState && window.__rentoraState.isDemoMode);
    if (!isDemoMode && currentUser && tenant && tenant.ownerId && tenant.ownerId !== currentUser.uid) {
      body.innerHTML = `<div class="pg-alert-banner pg-alert-error">Unauthorized: Cannot view credentials for another PG owner's tenant.</div>`;
      if (typeof window.openModal === 'function') window.openModal('modalPgTenantCredentials');
      return;
    }

    if (!accountInfo || accountInfo.accountMode === 'not_created') {
      body.innerHTML = `
        <div class="pg-alert-banner pg-alert-info">
          <strong>${esc(tenant.name)}</strong> was allocated to Room ${esc(tenant.roomNumber)} • ${esc(tenant.bedNumber)} without Tenant App login credentials.
        </div>
      `;
      if (typeof window.openModal === 'function') window.openModal('modalPgTenantCredentials');
      return;
    }

    const loginId = String(accountInfo.loginId || tenant.authLoginId || tenant.mobileNumber || tenant.mobile || '').trim();
    const authEmail = String(accountInfo.authEmail || tenant.authEmail || (loginId ? `${loginId}@tenant.rentora.app` : '')).trim();
    const mobileNum = String(accountInfo.mobileNumber || tenant.mobileNumber || tenant.mobile || loginId).trim();
    const isReused = accountInfo.accountMode === 'reused_linked';
    const validTempPass = !isReused && accountInfo.temporaryPassword && String(accountInfo.temporaryPassword).trim()
      ? String(accountInfo.temporaryPassword).trim()
      : null;

    if (isReused) {
      const allCredText = [
        `Tenant Name: ${tenant.name}`,
        `Tenant Login ID: ${loginId}`,
        `Tenant App Auth Email: ${authEmail}`,
        `Mobile Number: ${mobileNum}`,
        'Existing account reused. Please use your existing password.'
      ].join('\n');

      body.innerHTML = `
        <div id="pgCredReusedNotice" class="pg-alert-banner pg-alert-info" style="margin-bottom:12px;">
          Existing account reused. Tenant must use their existing password.
        </div>
        <div class="pg-cred-box">
          ${credCopyRowHtml('Tenant Login ID', loginId, 'pgBtnCopyLoginId')}
          ${credCopyRowHtml('Tenant App Auth Email', authEmail, 'pgBtnCopyAuthEmail')}
          ${credCopyRowHtml('Tenant Mobile Number', mobileNum, 'pgBtnCopyMobile')}
          <div style="padding:10px 12px;border-radius:10px;background:#FFFBEB;border:1px solid #FDE68A;font-size:0.8rem;color:#92400E;margin-bottom:10px;">
            For security, existing permanent passwords are never retrieved or displayed.
          </div>
          <button type="button" id="pgBtnCopyAllCredentials" class="pg-btn pg-btn-primary" style="width:100%;" data-cred="${esc(allCredText)}" onclick="copyPgTenantCredentials(this.dataset.cred, 'All Credentials')">Copy All Credentials</button>
        </div>
      `;
    } else {
      const allCredLines = [
        `Tenant Name: ${tenant.name}`,
        `Tenant Login ID: ${loginId}`,
        `Tenant App Auth Email: ${authEmail}`,
        `Mobile Number: ${mobileNum}`
      ];
      if (validTempPass) {
        allCredLines.push(`Temporary Password: ${validTempPass}`);
      }
      const allCredText = allCredLines.join('\n');

      body.innerHTML = `
        <div class="pg-alert-banner pg-alert-info" style="margin-bottom:12px;">
          Share these credentials with <strong>${esc(tenant.name)}</strong> now. First login in Rentora Tenant App will require creating a personal password.
        </div>
        <div class="pg-cred-box">
          ${credCopyRowHtml('Tenant Login ID', loginId, 'pgBtnCopyLoginId')}
          ${credCopyRowHtml('Tenant App Auth Email', authEmail, 'pgBtnCopyAuthEmail')}
          ${credCopyRowHtml('Tenant Mobile Number', mobileNum, 'pgBtnCopyMobile')}
          ${validTempPass
            ? credCopyRowHtml('Temporary Password', validTempPass, 'pgBtnCopyTempPassword', '#4F46E5')
            : `<div id="pgCredTempPassMissing" style="padding:10px 12px;border-radius:10px;background:#FEF2F2;border:1px solid #FECACA;font-size:0.8rem;color:#991B1B;margin-bottom:8px;">
                Temporary password is unavailable in this session (${esc(accountInfo.vaultStatus || 'not retrieved')}). Use <strong>Reset Password</strong> on the Tenant Profile if needed.
              </div>`}
          <button type="button" id="pgBtnCopyAllCredentials" class="pg-btn pg-btn-primary" style="width:100%;margin-top:4px;" data-cred="${esc(allCredText)}" onclick="copyPgTenantCredentials(this.dataset.cred, 'All Credentials')">Copy All Credentials</button>
        </div>
      `;
    }
    if (typeof window.openModal === 'function') window.openModal('modalPgTenantCredentials');
  }
  window.openPgCredentialsModal = openPgCredentialsModal;

  window.copyPgTenantCredentials = function (text, label) {
    const val = String(text || '');
    if (!val) {
      toast('Nothing to copy.', 'info');
      return;
    }
    const successMsg = label ? `${label} copied to clipboard!` : 'Tenant credentials copied to clipboard!';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val)
        .then(() => toast(successMsg, 'success'))
        .catch(() => fallbackCopyText(val, successMsg));
    } else {
      fallbackCopyText(val, successMsg);
    }
  };

  function fallbackCopyText(val, successMsg) {
    try {
      const ta = document.createElement('textarea');
      ta.value = val;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = typeof document.execCommand === 'function' && document.execCommand('copy');
      ta.remove();
      toast(ok ? successMsg : 'Clipboard unavailable — please copy manually.', ok ? 'success' : 'info');
    } catch (_) {
      toast('Clipboard unavailable — please copy manually.', 'info');
    }
  }

  window.openPgTenantProfile = function (tenantId) {
    _pgTenantUiState.mode = 'profile';
    _pgTenantUiState.selectedTenantId = tenantId;
    _pgTenantUiState.revealedTempPassByTenantId = {};
    if (svc().state.activeRoute !== 'tenants') {
      window.navigatePgRoute('tenants');
      return;
    }
    renderPgTenantsPanel();
  };

  window.backToPgTenantList = function () {
    _pgTenantUiState.mode = 'list';
    _pgTenantUiState.selectedTenantId = null;
    _pgTenantUiState.revealedTempPassByTenantId = {};
    renderPgTenantsPanel();
  };

  function renderPgTenantProfileView(container) {
    const pgState = svc().state;
    let tenant = null;
    try {
      tenant = typeof svc().getHydratedPgTenantProfile === 'function'
        ? svc().getHydratedPgTenantProfile(_pgTenantUiState.selectedTenantId)
        : (pgState.pgTenants || []).find(t => t.id === _pgTenantUiState.selectedTenantId);
    } catch (authErr) {
      container.innerHTML = `<div class="pg-card"><div class="pg-alert-banner pg-alert-error">${esc(authErr.message || 'Unauthorized tenant access.')}</div></div>`;
      return;
    }

    if (!tenant) {
      _pgTenantUiState.mode = 'list';
      renderPgTenantsListView(container);
      return;
    }

    const pg = tenant.pg || (pgState.pgProperties || []).find(p => p.id === tenant.pgId);
    const room = tenant.room || (pgState.pgRooms || []).find(r => r.id === tenant.roomId);
    const bed = tenant.bed || (pgState.pgBeds || []).find(b => b.id === tenant.bedId);
    const payments = Array.isArray(tenant.payments) ? tenant.payments : (typeof svc().getPgTenantPayments === 'function' ? svc().getPgTenantPayments(tenant.id) : []);
    const bills = Array.isArray(tenant.bills) ? tenant.bills : (typeof svc().getPgTenantBills === 'function' ? svc().getPgTenantBills(tenant.id) : []);

    const advDue = Number(tenant.advanceDueAmount || 0);
    const advPaid = Number(tenant.advancePaidAmount || 0);
    const advRem = Math.max(0, advDue - advPaid);
    const depDue = Number(tenant.securityDepositAmount || 0);
    const depPaid = Number(tenant.securityDepositPaidAmount || 0);
    const depRem = Math.max(0, depDue - depPaid);
    const outstandingDues = Number(tenant.outstandingDues || bills.reduce((s, b) => s + Math.max(0, Number(b.currentBillRemaining || 0)), 0));
    const isDisabled = String(tenant.loginStatus || 'not_created').toLowerCase() === 'disabled';
    const hasAccount = Boolean(tenant.tenantAuthUid) || tenant.loginStatus === 'active' || tenant.loginStatus === 'disabled';
    const isFirstLoginPending = hasAccount && Boolean(tenant.isFirstLogin);
    const isReusedWithoutVault = tenant.accountStatus === 'reused_linked' && !tenant.hasTempCredentialVault;
    const revealState = (_pgTenantUiState.revealedTempPassByTenantId || {})[tenant.id] || null;
    if ((!isFirstLoginPending || isReusedWithoutVault) && revealState) {
      delete _pgTenantUiState.revealedTempPassByTenantId[tenant.id];
    }

    const accountStatusPill = !hasAccount
      ? `<span class="pg-status-badge pg-status-pending">Not Created</span>`
      : isDisabled
        ? `<span class="pg-status-badge pg-status-unpaid">Disabled</span>`
        : isFirstLoginPending
          ? `<span class="pg-status-badge pg-status-partial">First Login Pending</span>`
          : `<span class="pg-status-badge pg-status-paid">Active</span>`;

    const paymentCategoryBadge = (cat) => {
      switch (cat) {
        case 'security_deposit':
          return `<span class="pg-status-badge pg-badge-purple">Security Deposit</span>`;
        case 'monthly_rent':
          return `<span class="pg-status-badge pg-badge-indigo">Monthly Rent</span>`;
        case 'transfer_additional_advance':
          return `<span class="pg-status-badge pg-status-paid">Transfer Advance</span>`;
        case 'transfer_advance_refund':
        case 'advance_rent_refund':
          return `<span class="pg-status-badge pg-status-partial">Advance Refund</span>`;
        case 'security_deposit_refund':
          return `<span class="pg-status-badge pg-badge-purple">Deposit Refund</span>`;
        case 'checkout_due_collection':
          return `<span class="pg-status-badge pg-badge-indigo">Checkout Collection</span>`;
        case 'transfer_adjustment':
          return `<span class="pg-status-badge pg-status-partial">Transfer Adj.</span>`;
        default:
          return `<span class="pg-status-badge pg-status-paid">Advance Rent</span>`;
      }
    };

    const tempCredText = (revealState && revealState.password)
      ? `Rentora Tenant App Login\nTenant: ${tenant.name}\nMobile Login ID: ${tenant.authLoginId || tenant.mobileNumber}\nAuth Email: ${tenant.authEmail || `${tenant.mobileNumber}@tenant.rentora.app`}\nTemporary Password: ${revealState.password}\nNote: Change temporary password on first login.`
      : '';

    let passwordSectionHtml = '';
    if (!hasAccount) {
      passwordSectionHtml = `
        <div style="margin-top:12px;padding:12px;border-radius:10px;background:#F8FAFC;border:1px solid #E2E8F0;font-size:0.82rem;color:#64748B;">
          No Rentora Tenant App login account has been created for this tenant.
        </div>
      `;
    } else if (isFirstLoginPending && isReusedWithoutVault) {
      passwordSectionHtml = `
        <div id="pgTempPassLifecycleBox" style="margin-top:12px;padding:14px;border-radius:12px;background:#EFF6FF;border:1px solid #BFDBFE;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
            <div>
              <div style="font-size:0.78rem;font-weight:700;color:#1E40AF;text-transform:uppercase;letter-spacing:0.03em;">Reused Existing Account — Existing Password Not Retrievable</div>
              <div style="font-size:0.8rem;color:#1D4ED8;margin-top:2px;">
                This tenant is linked to an existing Rentora Tenant App account. Existing passwords are never stored or retrievable. Use <strong>Reset Password</strong> above to generate a new temporary password if needed.
              </div>
            </div>
            <span id="pgTempPasswordMaskedValue" style="font-family:monospace;font-size:1.05rem;font-weight:800;padding:6px 12px;border-radius:8px;background:#FFFFFF;border:1px solid #93C5FD;color:#475569;letter-spacing:0.16em;">••••••••••••</span>
          </div>
        </div>
      `;
    } else if (isFirstLoginPending) {
      passwordSectionHtml = `
        <div id="pgTempPassLifecycleBox" style="margin-top:12px;padding:14px;border-radius:12px;background:#FFFBEB;border:1px solid #FDE68A;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
            <div>
              <div style="font-size:0.78rem;font-weight:700;color:#92400E;text-transform:uppercase;letter-spacing:0.03em;">Temporary Password (First Login Pending)</div>
              <div style="font-size:0.8rem;color:#78350F;margin-top:2px;">
                Encrypted credential accessible only to the authorized owner until the tenant sets their personal password on first login.
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${revealState && revealState.password ? `
                <button type="button" id="pgBtnHideTempPass" class="pg-btn pg-btn-secondary" style="padding:6px 12px;font-size:0.8rem;" onclick="handleHidePgTempPassword('${esc(tenant.id)}')">Hide Password</button>
                <button type="button" id="pgBtnCopyTempCred" class="pg-btn pg-btn-primary" style="padding:6px 12px;font-size:0.8rem;" data-cred="${esc(tempCredText)}" onclick="copyPgTenantCredentials(this.dataset.cred)">Copy Credentials</button>
              ` : `
                <button type="button" id="pgBtnRevealTempPass" class="pg-btn pg-btn-primary" style="padding:6px 12px;font-size:0.8rem;" onclick="handleRevealPgTempPassword('${esc(tenant.id)}')">Reveal Temporary Password</button>
              `}
            </div>
          </div>
          <div style="margin-top:10px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
            <span id="pgTempPasswordValue" style="font-family:monospace;font-size:1.05rem;font-weight:800;padding:6px 12px;border-radius:8px;background:#FFFFFF;border:1px solid #FCD34D;color:${revealState && revealState.password ? '#4F46E5' : '#64748B'};letter-spacing:${revealState && revealState.password ? '0.04em' : '0.16em'};">
              ${revealState && revealState.password ? esc(revealState.password) : '••••••••••••'}
            </span>
            ${revealState && revealState.error ? `<span style="font-size:0.78rem;color:#B91C1C;font-weight:600;">${esc(revealState.error)}</span>` : ''}
          </div>
        </div>
      `;
    } else {
      passwordSectionHtml = `
        <div id="pgTempPassLifecycleBox" style="margin-top:12px;padding:14px;border-radius:12px;background:#F0FDF4;border:1px solid #BBF7D0;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
            <div>
              <div style="font-size:0.78rem;font-weight:700;color:#166534;text-transform:uppercase;letter-spacing:0.03em;">Password Permanently Masked (Active Account)</div>
              <div style="font-size:0.8rem;color:#15803D;margin-top:2px;">
                Tenant has completed first-login setup. Their personal password is never stored or retrievable. Use Reset Password if the tenant forgot their password.
              </div>
            </div>
            <span id="pgTempPasswordMaskedValue" style="font-family:monospace;font-size:1.05rem;font-weight:800;padding:6px 12px;border-radius:8px;background:#FFFFFF;border:1px solid #86EFAC;color:#475569;letter-spacing:0.16em;">••••••••••••</span>
          </div>
        </div>
      `;
    }

    const isVacated = String(tenant.status || 'active').toLowerCase() === 'vacated';
    const vacateRecord = typeof svc().getPgTenantVacateRecord === 'function' ? svc().getPgTenantVacateRecord(tenant.id) : null;

    container.innerHTML = `
      <div class="pg-panel-header">
        <div>
          <button type="button" class="pg-btn pg-btn-secondary" style="margin-bottom:8px;" onclick="backToPgTenantList()">← Back to Tenant Directory</button>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <div class="pg-panel-title">${esc(tenant.name)}</div>
            ${isVacated ? `<span class="pg-status-badge pg-status-pending">Vacated${tenant.vacatingDate ? ` (${esc(tenant.vacatingDate)})` : ''}</span>` : ''}
          </div>
          <div class="pg-panel-sub">${esc(tenant.pgName || (pg ? pg.name : 'PG'))} • Room ${esc(tenant.roomNumber || (room ? room.roomNumber : '—'))} (${esc(tenant.floor || (room ? room.floor : '1st Floor'))}) • ${esc(tenant.bedNumber || (bed ? bed.bedNumber : '—'))}</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${(!isVacated && tenant.bedId) ? `<button type="button" id="pgBtnVacateBed" class="pg-btn pg-btn-danger" onclick="openPgVacateBedModal('${esc(tenant.id)}')">Vacate Bed</button>` : ''}
          ${(!isVacated && tenant.bedId) ? `<button type="button" class="pg-btn pg-btn-secondary" onclick="openPgBedTransferForTenant('${esc(tenant.id)}')">⇄ Transfer Bed</button>` : ''}
          <button type="button" class="pg-btn pg-btn-secondary" onclick="openPgTenantBillingHistory('${esc(tenant.id)}')">Monthly Billing History</button>
          <button type="button" class="pg-btn pg-btn-secondary" onclick="openPgEditTenantModal('${esc(tenant.id)}')">Edit Details</button>
          ${!isVacated ? `<button type="button" class="pg-btn pg-btn-primary" onclick="openPgRecordPaymentModal('${esc(tenant.id)}', 'advance_rent')">+ Record Advance Rent</button>` : ''}
          ${!isVacated ? `<button type="button" class="pg-btn pg-btn-secondary" onclick="openPgRecordPaymentModal('${esc(tenant.id)}', 'security_deposit')">+ Record Deposit</button>` : ''}
        </div>
      </div>

      ${vacateRecord ? `
        <div class="pg-card" style="background:#F8FAFC;border:1.5px solid #CBD5E1;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div>
            <div style="font-weight:800;color:#0F172A;">Checkout Completed — ${esc(vacateRecord.vacateNumber || vacateRecord.id)}</div>
            <div style="font-size:0.82rem;color:#475569;margin-top:2px;">
              Vacated on <strong>${esc(vacateRecord.vacatingDate)}</strong> • Reason: ${esc(vacateRecord.reason || '—')} •
              ${vacateRecord.totalRefundedAmount > 0 ? `Refunded ${formatInr(vacateRecord.totalRefundedAmount)}` : vacateRecord.collectedAmount > 0 ? `Collected ${formatInr(vacateRecord.collectedAmount)}` : 'Settled'}
            </div>
          </div>
          <button type="button" class="pg-btn pg-btn-secondary" onclick="openPgVacateDetailsModal('${esc(vacateRecord.id)}')">View Checkout Settlement</button>
        </div>
      ` : ''}

      <div class="pg-profile-grid">
        <div class="pg-profile-section">
          <div class="pg-card-title" style="margin-bottom:12px;">A. Personal &amp; B. Contact Details</div>
          <div class="pg-profile-kv-grid">
            <div class="pg-profile-kv"><span>Full Name</span><strong>${esc(tenant.name)}</strong></div>
            <div class="pg-profile-kv"><span>Gender</span><strong>${esc(tenant.gender || '—')}</strong></div>
            <div class="pg-profile-kv"><span>Mobile Number</span><strong>${esc(tenant.mobileNumber || tenant.mobile || '—')}</strong></div>
            <div class="pg-profile-kv"><span>Gmail / Email</span><strong>${tenant.email ? esc(tenant.email) : 'Not Provided'}</strong></div>
            <div class="pg-profile-kv"><span>Occupation</span><strong>${tenant.occupation ? esc(tenant.occupation) : '—'}</strong></div>
            <div class="pg-profile-kv"><span>Total Family Members</span><strong>${esc(tenant.totalMembers || 1)}</strong></div>
            <div class="pg-profile-kv"><span>Emergency Contact</span><strong>${tenant.emergencyContact ? esc(tenant.emergencyContact) : '—'}</strong></div>
            <div class="pg-profile-kv"><span>Move-In Date</span><strong>${esc(tenant.moveInDate || '—')}</strong></div>
            <div class="pg-profile-kv" style="grid-column:1/-1;"><span>Current Address</span><strong>${tenant.currentAddress ? esc(tenant.currentAddress) : '—'}</strong></div>
          </div>
        </div>

        <div class="pg-profile-section">
          <div class="pg-card-title" style="margin-bottom:12px;">C. ID Proof &amp; D. PG Allocation &amp; E. Rent &amp; Utilities</div>
          <div class="pg-profile-kv-grid">
            <div class="pg-profile-kv"><span>ID Proof Type</span><strong>${esc(tenant.idProofType || 'None')}</strong></div>
            <div class="pg-profile-kv"><span>ID Proof Number</span><strong>${tenant.documentNumber ? esc(tenant.documentNumber) : '—'}</strong></div>
            <div class="pg-profile-kv"><span>PG Property</span><strong>${esc(tenant.pgName || (pg ? pg.name : '—'))}</strong></div>
            <div class="pg-profile-kv"><span>Room &amp; Floor</span><strong>Room ${esc(tenant.roomNumber || '—')} (${esc(tenant.floor || (room ? room.floor : '—'))})</strong></div>
            <div class="pg-profile-kv"><span>Sharing Type</span><strong>${esc(tenant.sharingType || (room ? room.sharingName || room.sharingType : '—'))}</strong></div>
            <div class="pg-profile-kv"><span>Food Preference</span><strong>${esc(tenant.foodPreference || 'Not Specified')}</strong></div>
            <div class="pg-profile-kv"><span>Allocated Bed</span><strong>${esc(tenant.bedNumber || (bed ? bed.bedNumber : '—'))} (${isVacated ? 'Vacated' : 'Occupied'})</strong></div>
            <div class="pg-profile-kv"><span>Applicable Monthly Rent</span><strong style="color:#4F46E5;font-size:1.05rem;">${formatInr(tenant.applicableMonthlyRent ?? tenant.monthlyRent)}/mo</strong></div>
            <div class="pg-profile-kv"><span>Electricity Plan</span><strong>${esc(tenant.electricityPlan || 'Included in Monthly Rent')}</strong></div>
            <div class="pg-profile-kv"><span>Outstanding Dues</span><strong style="color:${outstandingDues > 0 ? '#DC2626' : '#16A34A'};font-size:1.02rem;">${formatInr(outstandingDues)}</strong></div>
            ${tenant.pendingScheduledRentChange && !tenant.pendingScheduledRentChange.activated ? `<div class="pg-profile-kv"><span>Scheduled Transfer Rent (Option B)</span><strong style="color:#D97706;">${formatInr(tenant.pendingScheduledRentChange.nextMonthlyRent)}/mo from ${esc(formatBillMonthLabel(tenant.pendingScheduledRentChange.effectiveMonth))}</strong></div>` : ''}
            <div class="pg-profile-kv"><span>Rent Config Ref</span><strong>${esc(tenant.rentConfigReference || 'Historical Rate')}</strong></div>
            <div class="pg-profile-kv"><span>Allocation Date &amp; Status</span><strong>${esc(tenant.allocationDate || tenant.moveInDate || '—')} • ${esc(tenant.status || 'active')}</strong></div>
          </div>
        </div>

        <div class="pg-profile-section">
          <div class="pg-payment-box-header" style="margin-bottom:12px;">
            <div class="pg-card-title">F. Advance Rent Summary</div>
            ${paymentBadgeHtml(tenant.advancePaymentStatus || tenant.paymentStatus)}
          </div>
          <div class="pg-profile-kv-grid">
            <div class="pg-profile-kv"><span>Advance Period</span><strong>${esc(tenant.advancePeriod || 'First Month Advance')}</strong></div>
            <div class="pg-profile-kv"><span>Advance Due</span><strong>${formatInr(advDue)}</strong></div>
            <div class="pg-profile-kv"><span>Advance Paid</span><strong style="color:#16A34A;">${formatInr(advPaid)}</strong></div>
            <div class="pg-profile-kv"><span>Remaining Advance</span><strong style="color:${advRem > 0 ? '#D97706' : '#0F172A'};">${formatInr(advRem)}</strong></div>
          </div>
        </div>

        <div class="pg-profile-section">
          <div class="pg-payment-box-header" style="margin-bottom:12px;">
            <div class="pg-card-title">G. Security Deposit Details</div>
            ${paymentBadgeHtml(tenant.securityDepositStatus)}
          </div>
          <div class="pg-profile-kv-grid">
            <div class="pg-profile-kv"><span>Refund Policy</span><strong>${tenant.securityDepositRefundable === false ? 'Non-Refundable' : 'Refundable Deposit'}</strong></div>
            <div class="pg-profile-kv"><span>Deposit Due</span><strong>${formatInr(depDue)}</strong></div>
            <div class="pg-profile-kv"><span>Deposit Received</span><strong style="color:#4F46E5;">${formatInr(depPaid)}</strong></div>
            <div class="pg-profile-kv"><span>Remaining Deposit</span><strong style="color:${depRem > 0 ? '#D97706' : '#0F172A'};">${formatInr(depRem)}</strong></div>
          </div>
        </div>
      </div>

      <div class="pg-profile-section" style="margin-top:16px;">
        <div class="pg-payment-box-header" style="margin-bottom:12px;">
          <div class="pg-card-title">I. Rentora Tenant App Account Status</div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            ${accountStatusPill}
            ${hasAccount ? `
              <button type="button" id="pgBtnResetTenantPassword" class="pg-btn pg-btn-secondary" style="padding:6px 12px;font-size:0.8rem;"
                onclick="openPgResetPasswordConfirmModal('${esc(tenant.id)}')">
                Reset Password
              </button>
              <button type="button" class="pg-btn ${isDisabled ? 'pg-btn-primary' : 'pg-btn-danger'}" style="padding:6px 12px;font-size:0.8rem;"
                onclick="handlePgToggleTenantLoginStatus('${esc(tenant.id)}', '${isDisabled ? 'active' : 'disabled'}')">
                ${isDisabled ? 'Enable App Login' : 'Disable App Login'}
              </button>
            ` : ''}
          </div>
        </div>
        <div class="pg-profile-kv-grid">
          <div class="pg-profile-kv"><span>Tenant Login ID</span><strong>${esc(tenant.authLoginId || tenant.mobileNumber || tenant.mobile || '—')}</strong></div>
          <div class="pg-profile-kv"><span>Auth Email Identifier</span><strong>${esc(tenant.authEmail || `${tenant.mobileNumber || tenant.mobile}@tenant.rentora.app`)}</strong></div>
          <div class="pg-profile-kv"><span>First-Login Password Setup</span><strong>${isFirstLoginPending ? 'First Login Pending (Tenant sets password on 1st login)' : (hasAccount ? 'Active (Completed)' : 'Not Created')}</strong></div>
          <div class="pg-profile-kv"><span>Account Source</span><strong>${tenant.accountStatus === 'reused_linked' ? 'Reused Existing Owner Account' : (hasAccount ? 'Created on PG Registration' : 'Not Created')}</strong></div>
        </div>
        ${passwordSectionHtml}
      </div>

      <div class="pg-profile-section" style="margin-top:16px;">
        <div class="pg-payment-box-header" style="margin-bottom:12px;">
          <div class="pg-card-title">K. Monthly Bills &amp; Outstanding Dues (${bills.length})</div>
          <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-size:0.82rem;">
            <span>Total Billed: <strong>${formatInr(tenant.totalBilled)}</strong></span>
            <span>Paid: <strong style="color:#16A34A;">${formatInr(tenant.totalBillsPaid)}</strong></span>
            <span>Outstanding Dues: <strong style="color:${outstandingDues > 0 ? '#DC2626' : '#16A34A'};">${formatInr(outstandingDues)}</strong></span>
          </div>
        </div>
        ${bills.length === 0 ? `<div class="pg-empty-box">No monthly bills generated for ${esc(tenant.name)} yet.</div>` : `
          <div class="pg-table-wrap">
            <table class="pg-table">
              <thead>
                <tr>
                  <th>Bill Month</th>
                  <th>Bill #</th>
                  <th style="text-align:right;">Rent + Prev Due</th>
                  <th style="text-align:right;">Paid</th>
                  <th style="text-align:right;">Remaining</th>
                  <th>Status</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${bills.map(b => `
                  <tr>
                    <td><strong>${esc(formatBillMonthLabel(b.billingMonth))}</strong></td>
                    <td style="font-family:monospace;font-size:0.8rem;">${esc(b.billNumber || b.id)}</td>
                    <td style="text-align:right;">${formatInr(b.totalPayable)}</td>
                    <td style="text-align:right;color:#16A34A;">${formatInr(b.paidAmount ?? b.totalPaid ?? 0)}</td>
                    <td style="text-align:right;font-weight:700;color:${b.currentBillRemaining > 0 ? '#DC2626' : '#0F172A'};">${formatInr(b.currentBillRemaining)}</td>
                    <td>${paymentBadgeHtml(b.paymentStatus)}</td>
                    <td style="text-align:right;">
                      ${!b.isLegacyPropertyBill ? `<button type="button" class="pg-btn pg-btn-secondary" style="padding:4px 9px;font-size:0.76rem;" onclick="openPgBillDetailsModal('${esc(b.id)}')">View Bill</button>` : '<span style="font-size:0.74rem;color:#64748B;">Property Bill</span>'}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>

      <div class="pg-profile-section" style="margin-top:16px;">
        <div class="pg-payment-box-header" style="margin-bottom:12px;">
          <div class="pg-card-title">H. Immutable Payment History Ledger (${payments.length})</div>
          <span style="font-size:0.78rem;color:#64748B;">Previous payments are preserved cleanly and never overwritten.</span>
        </div>
        ${payments.length === 0 ? `<div class="pg-empty-box">No payments recorded yet for ${esc(tenant.name)}.</div>` : `
          <div class="pg-table-wrap">
            <table class="pg-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th>Notes</th>
                  <th style="text-align:right;">Amount</th>
                </tr>
              </thead>
              <tbody>
                ${payments.map(p => `
                  <tr>
                    <td>${esc(p.paymentDate || '—')}</td>
                    <td>${paymentCategoryBadge(p.paymentCategory)}</td>
                    <td>${esc(p.paymentMethod || 'Cash')}</td>
                    <td style="font-family:monospace;font-size:0.78rem;">${esc(p.transactionReference || '—')}</td>
                    <td>${esc(p.notes || (p.billNumber ? `Bill ${p.billNumber}` : '—'))}</td>
                    <td style="text-align:right;font-weight:700;">${formatInr(p.amount)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>

      ${(() => {
        const tTransfers = typeof svc().getPgTenantTransferHistory === 'function' ? svc().getPgTenantTransferHistory(tenant.id) : [];
        return `
          <div class="pg-profile-section" style="margin-top:16px;">
            <div class="pg-payment-box-header" style="margin-bottom:12px;">
              <div class="pg-card-title">J. Bed Transfer History (${tTransfers.length})</div>
              <button type="button" class="pg-btn pg-btn-secondary" style="padding:5px 11px;font-size:0.78rem;" onclick="openPgBedTransferForTenant('${esc(tenant.id)}')">+ Transfer Bed</button>
            </div>
            ${tTransfers.length === 0 ? `<div class="pg-empty-box">No bed transfers recorded for ${esc(tenant.name)} yet.</div>` : `
              <div class="pg-table-wrap">
                <table class="pg-table">
                  <thead>
                    <tr>
                      <th>Transfer Ref &amp; Date</th>
                      <th>Previous Allocation</th>
                      <th>New Allocation</th>
                      <th>Rent &amp; Food Change</th>
                      <th>Effective Month</th>
                      <th>Financial Settlement</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${tTransfers.map(tr => `
                      <tr>
                        <td><strong>${esc(tr.transferNumber || tr.id)}</strong><div style="font-size:0.75rem;color:#64748B;">${esc(tr.transferDate)}</div></td>
                        <td>${esc(tr.fromPgName)}<div style="font-size:0.75rem;color:#64748B;">Rm ${esc(tr.fromRoomNumber)} • ${esc(tr.fromBedNumber)}</div></td>
                        <td><strong>${esc(tr.toPgName)}</strong><div style="font-size:0.75rem;color:#4F46E5;">Rm ${esc(tr.toRoomNumber)} • ${esc(tr.toBedNumber)}</div></td>
                        <td>${formatInr(tr.previousMonthlyRent)} → <strong>${formatInr(tr.newMonthlyRent)}</strong><div style="font-size:0.74rem;color:#64748B;">${esc(tr.oldFoodPreference)} → ${esc(tr.newFoodPreference)}</div></td>
                        <td><span class="pg-status-badge pg-badge-indigo">${esc(formatBillMonthLabel(tr.rentEffectiveMonth))}</span></td>
                        <td style="font-size:0.78rem;color:#334155;">${esc(tr.settlementSummary || '—')}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        `;
      })()}
    `;
  }

  window.handleRevealPgTempPassword = async function (pgTenantId) {
    try {
      const res = await svc().revealPgTenantTempPassword(pgTenantId);
      if (res && res.available && res.temporaryPassword) {
        _pgTenantUiState.revealedTempPassByTenantId[pgTenantId] = {
          password: res.temporaryPassword,
          error: null
        };
      } else {
        _pgTenantUiState.revealedTempPassByTenantId[pgTenantId] = {
          password: null,
          error: (res && res.message) || 'Temporary password unavailable. Use Reset Password to generate a new temporary password.'
        };
      }
    } catch (err) {
      _pgTenantUiState.revealedTempPassByTenantId[pgTenantId] = {
        password: null,
        error: err.message || 'Unable to retrieve temporary password.'
      };
    }
    renderPgTenantsPanel();
  };

  window.handleHidePgTempPassword = function (pgTenantId) {
    if (_pgTenantUiState.revealedTempPassByTenantId) {
      delete _pgTenantUiState.revealedTempPassByTenantId[pgTenantId];
    }
    renderPgTenantsPanel();
  };

  window.openPgResetPasswordConfirmModal = function (pgTenantId) {
    const profile = typeof svc().getHydratedPgTenantProfile === 'function'
      ? svc().getHydratedPgTenantProfile(pgTenantId)
      : (svc().state.pgTenants || []).find(t => t.id === pgTenantId);
    if (!profile) return;

    openPgDynamicModal(
      'modalPgResetTenantPassword',
      `Reset Tenant App Password — ${esc(profile.name)}`,
      `
        <div class="pg-alert-banner pg-alert-info" style="margin-bottom:12px;">
          This generates a fresh temporary password for <strong>${esc(profile.name)}</strong> (Login ID: <code>${esc(profile.authLoginId || profile.mobileNumber)}</code>), revokes previous sessions, and requires them to set a new personal password on their next Rentora Tenant App login.
        </div>
        <div style="font-size:0.84rem;color:#475569;line-height:1.5;">
          • Reuses the existing tenant account (no duplicate tenant or auth record created).<br>
          • Previous personal password is never displayed or retrieved.<br>
          • New temporary password is encrypted on the server and cleared automatically once the tenant logs in.
        </div>
      `,
      `
        <button type="button" class="pg-btn pg-btn-secondary" onclick="closePgDynamicModal('modalPgResetTenantPassword')">Cancel</button>
        <button type="button" id="pgBtnConfirmResetPassword" class="pg-btn pg-btn-danger" onclick="confirmPgResetTenantPassword('${esc(pgTenantId)}')">Confirm Reset Password</button>
      `
    );
  };

  window.confirmPgResetTenantPassword = async function (pgTenantId) {
    const btn = document.getElementById('pgBtnConfirmResetPassword');
    if (btn) { btn.disabled = true; btn.textContent = 'Resetting...'; }
    try {
      const res = await svc().resetPgTenantPassword(pgTenantId);
      closePgDynamicModal('modalPgResetTenantPassword');
      if (res && res.temporaryPassword) {
        _pgTenantUiState.revealedTempPassByTenantId[pgTenantId] = {
          password: res.temporaryPassword,
          error: null
        };
      }
      renderPgTenantsPanel();
      toast('New temporary password generated. Share it with the tenant for first-login password setup.', 'success');
    } catch (err) {
      toast(err.message || 'Failed to reset tenant password', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Confirm Reset Password'; }
    }
  };

  // =========================================================================
  // PG BED VACATE / CHECKOUT MODAL & DETAILS
  // =========================================================================
  let _pgVacateModalState = null;

  window.openPgVacateBedModal = function (pgTenantId) {
    const profile = typeof svc().getHydratedPgTenantProfile === 'function'
      ? svc().getHydratedPgTenantProfile(pgTenantId)
      : (svc().state.pgTenants || []).find(t => t.id === pgTenantId);
    if (!profile) return;

    const elecType = String(profile.electricityBillType || (profile.pg && profile.pg.electricityBillType) || 'included').toLowerCase();
    const isMeteredElec = elecType === 'metered' || elecType === 'per_unit' || elecType === 'unit' ||
      Number(profile.electricityRatePerUnit ?? (profile.pg && profile.pg.electricityRatePerUnit) ?? 0) > 0;

    _pgVacateModalState = {
      pgTenantId: profile.id,
      tenantName: profile.name,
      pgName: profile.pgName,
      roomNumber: profile.roomNumber,
      bedNumber: profile.bedNumber,
      moveInDate: profile.moveInDate || '',
      isMeteredElec,
      initialElecReading: profile.initialElectricityReading ?? profile.initialMeterReading ?? 0,
      step: 'form', // 'form' | 'confirm'
      vacatingDate: todayIsoDate(),
      reason: '',
      finalElectricityReading: '',
      finalWaterReading: '',
      waterCharge: 0,
      otherCharges: 0,
      electricityChargeOverride: '',
      ownerNotes: '',
      adjustDepositAgainstDues: true,
      refundUnusedAdvanceRent: false,
      settlementAction: '',
      paymentMethod: 'UPI',
      transactionReference: '',
      refundAmount: '',
      collectedAmount: '',
      allowPartialCollection: false,
      carryForwardExcessAsCredit: false
    };

    renderPgVacateModal();
  };

  function computePgVacateModalPreview() {
    if (!_pgVacateModalState) return null;
    const s = _pgVacateModalState;
    try {
      return {
        preview: svc().previewPgTenantVacateSettlement({
          pgTenantId: s.pgTenantId,
          vacatingDate: s.vacatingDate,
          finalElectricityReading: s.finalElectricityReading,
          finalWaterReading: s.finalWaterReading,
          waterCharge: s.waterCharge,
          otherCharges: s.otherCharges,
          electricityCharge: s.electricityChargeOverride,
          adjustDepositAgainstDues: s.adjustDepositAgainstDues,
          refundUnusedAdvanceRent: s.refundUnusedAdvanceRent
        }),
        error: null
      };
    } catch (err) {
      return { preview: null, error: err.message || 'Invalid checkout details.' };
    }
  }

  function renderPgVacateModal() {
    if (!_pgVacateModalState) return;
    const s = _pgVacateModalState;
    const { preview, error } = computePgVacateModalPreview();

    if (preview && !s.settlementAction) {
      s.settlementAction = preview.netDueFromTenant > 0 ? 'collect' : (preview.totalRefundableToTenant > 0 ? 'refund' : 'adjust');
    }

    const breakdownHtml = error
      ? `<div class="pg-alert-banner pg-alert-error" style="margin-top:10px;">${esc(error)}</div>`
      : `
        <div id="pgVacateBreakdownBox" style="margin-top:10px;padding:12px;border-radius:12px;background:#F8FAFC;border:1px solid #E2E8F0;">
          <div style="font-size:0.8rem;font-weight:800;color:#0F172A;margin-bottom:8px;">Final Settlement Breakdown (${preview.occupiedDays}/${preview.totalDaysInMonth} occupied days in ${esc(preview.vacatingMonth)})</div>
          <div style="display:grid;grid-template-columns:1fr auto;gap:5px 12px;font-size:0.82rem;">
            <span>Previous Outstanding Bills</span><strong>${formatInr(preview.previousBillsDue)}</strong>
            <span>Current Outstanding Rent</span><strong>${formatInr(preview.currentMonthRentDue)}</strong>
            ${preview.pendingTransferAdjustmentCharge > 0 ? `<span>Pending Transfer Pro-Rata Charge</span><strong>${formatInr(preview.pendingTransferAdjustmentCharge)}</strong>` : ''}
            <span>Electricity Charge</span><strong>${formatInr(preview.electricityCharge)}</strong>
            <span>Water &amp; Other Charges</span><strong>${formatInr(preview.waterCharge + preview.otherCharges)}</strong>
            <span style="border-top:1px solid #CBD5E1;padding-top:4px;font-weight:700;">Total Eligible Dues</span><strong style="border-top:1px solid #CBD5E1;padding-top:4px;">${formatInr(preview.totalGrossDues)}</strong>
            <span style="color:#4F46E5;">Security Deposit Held</span><strong style="color:#4F46E5;">${formatInr(preview.securityDepositHeld)}</strong>
            <span style="color:#4F46E5;">Security Deposit Adjusted</span><strong style="color:#4F46E5;">-${formatInr(preview.depositAdjustedToDues)}</strong>
            <span style="color:#15803D;">Net Security Deposit Refund</span><strong style="color:#15803D;">${formatInr(preview.refundableDepositBalance)}</strong>
            ${preview.refundUnusedAdvanceRent ? `
              <span style="border-top:1px dashed #CBD5E1;padding-top:4px;">Applicable Monthly Rent</span><strong style="border-top:1px dashed #CBD5E1;padding-top:4px;">${formatInr(preview.applicableMonthlyRent)}</strong>
              <span>Total Billing Month Days</span><strong>${preview.totalDaysInMonth} days</strong>
              <span>Eligible Remaining Days</span><strong>${preview.eligibleRemainingDays} days</strong>
              <span>Daily Rent</span><strong>₹${Number(preview.dailyRent || 0).toFixed(2)}/day</strong>
              <span style="color:#0284C7;font-weight:700;">Unused Advance Rent Refund</span><strong style="color:#0284C7;">${formatInr(preview.refundableAdvanceBalance)}</strong>
            ` : `
              <span>Advance Rent Refund</span><strong>₹0</strong>
            `}
            ${preview.netDueFromTenant > 0 ? `<span style="color:#DC2626;font-weight:700;">Remaining Collectible</span><strong style="color:#DC2626;">${formatInr(preview.netDueFromTenant)}</strong>` : ''}
          </div>
          <div style="margin-top:10px;padding-top:8px;border-top:1.5px solid #CBD5E1;display:flex;justify-content:space-between;align-items:center;font-size:0.94rem;">
            ${preview.totalRefundableToTenant > 0
              ? `<strong style="color:#16A34A;">${preview.refundUnusedAdvanceRent ? 'Final Combined Refund' : 'Final Refund'}</strong><strong style="color:#16A34A;font-size:1.05rem;">${formatInr(preview.totalRefundableToTenant)}</strong>`
              : preview.netDueFromTenant > 0
                ? `<strong style="color:#DC2626;">Remaining Collectible</strong><strong style="color:#DC2626;font-size:1.05rem;">${formatInr(preview.netDueFromTenant)}</strong>`
                : `<strong style="color:#0F172A;">Final Refund</strong><strong style="color:#16A34A;">₹0 (Settled)</strong>`}
          </div>
          <div style="margin-top:8px;font-size:0.75rem;color:#475569;line-height:1.4;">
            Advance Rent is normally non-refundable. You may optionally choose to refund unused prepaid rent for the remaining days. Security Deposit is calculated separately after eligible outstanding dues adjustment.
          </div>
        </div>
      `;

    let bodyHtml = '';
    let footerHtml = '';

    if (s.step === 'confirm' && preview) {
      const actionLabel = s.settlementAction === 'refund'
        ? `Refund ${formatInr(s.refundAmount || preview.totalRefundableToTenant)}`
        : s.settlementAction === 'collect'
          ? `Collect ${formatInr(s.collectedAmount || preview.netDueFromTenant)}`
          : (s.carryForwardExcessAsCredit ? `Adjust & Carry Forward Credit ${formatInr(preview.totalRefundableToTenant)}` : 'Adjust & Settle');

      bodyHtml = `
        <div class="pg-alert-banner pg-alert-info" style="margin-bottom:12px;">
          Please review and confirm final checkout for <strong>${esc(s.tenantName)}</strong>. This atomically marks <strong>${esc(s.bedNumber)}</strong> as VACANT while preserving all historical bills, payments, and Tenant App access.
        </div>
        <div class="pg-profile-kv-grid">
          <div class="pg-profile-kv"><span>Tenant</span><strong>${esc(s.tenantName)}</strong></div>
          <div class="pg-profile-kv"><span>PG • Room • Bed</span><strong>${esc(s.pgName)} • Rm ${esc(s.roomNumber)} • ${esc(s.bedNumber)}</strong></div>
          <div class="pg-profile-kv"><span>Vacating Date</span><strong>${esc(s.vacatingDate)}</strong></div>
          <div class="pg-profile-kv"><span>Prorated Final Rent</span><strong>${formatInr(preview.rentBreakdown.proratedCurrentMonthRent)}</strong></div>
          <div class="pg-profile-kv"><span>Total Eligible Dues</span><strong>${formatInr(preview.totalGrossDues)}</strong></div>
          <div class="pg-profile-kv"><span>Optional Advance Rent Refund</span><strong>${formatInr(preview.refundableAdvanceBalance)}</strong></div>
          <div class="pg-profile-kv"><span>Deposit Adjusted / Refund</span><strong>${formatInr(preview.depositAdjustedToDues)} / ${formatInr(preview.refundableDepositBalance)}</strong></div>
          <div class="pg-profile-kv"><span>Net Settlement Action</span><strong style="color:#4F46E5;">${esc(actionLabel)}</strong></div>
        </div>
      `;
      footerHtml = `
        <button type="button" class="pg-btn pg-btn-secondary" onclick="setPgVacateStep('form')">← Back to Edit</button>
        <button type="button" id="pgBtnConfirmVacateBed" class="pg-btn pg-btn-danger" onclick="confirmPgTenantVacate()">Confirm &amp; Vacate Bed</button>
      `;
    } else {
      const showRefInput = s.paymentMethod !== 'Cash' && ((preview && (preview.netDueFromTenant > 0 || (preview.totalRefundableToTenant > 0 && !s.carryForwardExcessAsCredit))));
      const isUpiRequired = s.paymentMethod === 'UPI';

      bodyHtml = `
        <div style="display:flex;flex-direction:column;gap:10px;">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="pgVacateDate">Vacating Date <span style="color:#EF4444;">*</span></label>
              <input type="date" id="pgVacateDate" class="form-control" value="${esc(s.vacatingDate)}" ${s.moveInDate ? `min="${esc(s.moveInDate)}"` : ''} onchange="updatePgVacateField('vacatingDate', this.value, true)">
            </div>
            <div class="form-group">
              <label class="form-label" for="pgVacateReason">Reason for Leaving <span style="color:#EF4444;">*</span></label>
              <input type="text" id="pgVacateReason" class="form-control" placeholder="e.g., Job relocation, Course completed" value="${esc(s.reason)}" oninput="updatePgVacateField('reason', this.value, false)">
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="pgVacateElecReading">Final Electricity Reading ${s.isMeteredElec ? `(Initial: ${s.initialElecReading})` : '(Optional)'}</label>
              <input type="number" id="pgVacateElecReading" class="form-control" min="0" step="1" placeholder="Meter reading" value="${esc(s.finalElectricityReading)}" onchange="updatePgVacateField('finalElectricityReading', this.value, true)">
            </div>
            <div class="form-group">
              <label class="form-label" for="pgVacateWaterReading">Final Water Reading (Optional)</label>
              <input type="number" id="pgVacateWaterReading" class="form-control" min="0" step="1" placeholder="Meter reading" value="${esc(s.finalWaterReading)}" onchange="updatePgVacateField('finalWaterReading', this.value, true)">
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="pgVacateWaterCharge">Water Charge (₹)</label>
              <input type="number" id="pgVacateWaterCharge" class="form-control" min="0" step="1" value="${esc(s.waterCharge)}" onchange="updatePgVacateField('waterCharge', this.value, true)">
            </div>
            <div class="form-group">
              <label class="form-label" for="pgVacateOtherCharge">Other Charges (₹)</label>
              <input type="number" id="pgVacateOtherCharge" class="form-control" min="0" step="1" value="${esc(s.otherCharges)}" onchange="updatePgVacateField('otherCharges', this.value, true)">
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="pgVacateNotes">Owner Notes (Optional)</label>
            <input type="text" id="pgVacateNotes" class="form-control" placeholder="Room inspection / key handover notes" value="${esc(s.ownerNotes)}" oninput="updatePgVacateField('ownerNotes', this.value, false)">
          </div>

          <label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;font-weight:600;cursor:pointer;">
            <input type="checkbox" id="pgVacateAdjustDeposit" ${s.adjustDepositAgainstDues ? 'checked' : ''} onchange="updatePgVacateField('adjustDepositAgainstDues', this.checked, true)">
            Explicitly allow Security Deposit adjustment against unpaid checkout dues
          </label>

          <label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;font-weight:600;cursor:pointer;color:#0F172A;">
            <input type="checkbox" id="pgVacateRefundAdvanceToggle" ${s.refundUnusedAdvanceRent ? 'checked' : ''} onchange="updatePgVacateField('refundUnusedAdvanceRent', this.checked, true)">
            Also refund unused Advance Rent for remaining days?
          </label>

          ${breakdownHtml}

          ${preview ? `
            <div class="form-row" style="margin-top:4px;">
              <div class="form-group">
                <label class="form-label" for="pgVacateAction">Settlement Option</label>
                <select id="pgVacateAction" class="form-control" onchange="updatePgVacateField('settlementAction', this.value, true)">
                  ${preview.totalRefundableToTenant > 0 ? `<option value="refund" ${s.settlementAction === 'refund' ? 'selected' : ''}>A. Refund to Tenant (${formatInr(preview.totalRefundableToTenant)})</option>` : ''}
                  <option value="adjust" ${s.settlementAction === 'adjust' ? 'selected' : ''}>B. Adjust &amp; Settle Balances</option>
                  ${preview.netDueFromTenant > 0 ? `<option value="collect" ${s.settlementAction === 'collect' ? 'selected' : ''}>C. Collect Outstanding (${formatInr(preview.netDueFromTenant)})</option>` : ''}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="pgVacatePayMethod">Payment Method</label>
                <select id="pgVacatePayMethod" class="form-control" onchange="updatePgVacateField('paymentMethod', this.value, true)">
                  <option value="UPI" ${s.paymentMethod === 'UPI' ? 'selected' : ''}>UPI</option>
                  <option value="Cash" ${s.paymentMethod === 'Cash' ? 'selected' : ''}>Cash</option>
                  <option value="Bank Transfer" ${s.paymentMethod === 'Bank Transfer' ? 'selected' : ''}>Bank Transfer</option>
                  <option value="Other" ${s.paymentMethod === 'Other' ? 'selected' : ''}>Other</option>
                </select>
              </div>
            </div>
            ${showRefInput ? `
              <div class="form-group">
                <label class="form-label" for="pgVacateTxnRef">${isUpiRequired ? 'UPI Transaction ID / UTR <span style="color:#EF4444;">*</span>' : 'Transaction Reference (Optional)'}</label>
                <input type="text" id="pgVacateTxnRef" class="form-control" placeholder="${isUpiRequired ? 'Enter mandatory UPI UTR' : 'Optional reference'}" value="${esc(s.transactionReference)}" oninput="updatePgVacateField('transactionReference', this.value, false)">
              </div>
            ` : ''}
          ` : ''}
        </div>
      `;
      footerHtml = `
        <button type="button" class="pg-btn pg-btn-secondary" onclick="closePgDynamicModal('modalPgVacateBed')">Cancel</button>
        <button type="button" id="pgBtnReviewVacate" class="pg-btn pg-btn-primary" ${error ? 'disabled' : ''} onclick="setPgVacateStep('confirm')">Review Checkout Summary →</button>
      `;
    }

    openPgDynamicModal(
      'modalPgVacateBed',
      `Vacate Bed &amp; Checkout — ${esc(s.tenantName)}`,
      bodyHtml,
      footerHtml
    );
  }

  window.updatePgVacateField = function (field, value, rerender) {
    if (!_pgVacateModalState) return;
    _pgVacateModalState[field] = value;
    if (rerender) renderPgVacateModal();
  };

  window.setPgVacateStep = function (nextStep) {
    if (!_pgVacateModalState) return;
    if (nextStep === 'confirm') {
      if (!String(_pgVacateModalState.reason || '').trim()) {
        toast('Please enter Reason for Leaving before proceeding.', 'error');
        return;
      }
      const { preview, error } = computePgVacateModalPreview();
      if (error || !preview) {
        toast(error || 'Invalid checkout details.', 'error');
        return;
      }
      if ((preview.netDueFromTenant > 0 || (preview.totalRefundableToTenant > 0 && !_pgVacateModalState.carryForwardExcessAsCredit)) &&
          _pgVacateModalState.paymentMethod === 'UPI' && !String(_pgVacateModalState.transactionReference || '').trim()) {
        toast('UPI Transaction ID / UTR is mandatory for UPI checkout settlement.', 'error');
        return;
      }
    }
    _pgVacateModalState.step = nextStep;
    renderPgVacateModal();
  };

  window.confirmPgTenantVacate = async function () {
    if (!_pgVacateModalState) return;
    const s = _pgVacateModalState;
    const btn = document.getElementById('pgBtnConfirmVacateBed');
    if (btn) { btn.disabled = true; btn.textContent = 'Processing Checkout...'; }
    try {
      const res = await svc().executePgTenantVacate({
        pgTenantId: s.pgTenantId,
        vacatingDate: s.vacatingDate,
        reason: s.reason,
        ownerNotes: s.ownerNotes,
        finalElectricityReading: s.finalElectricityReading,
        finalWaterReading: s.finalWaterReading,
        waterCharge: s.waterCharge,
        otherCharges: s.otherCharges,
        electricityCharge: s.electricityChargeOverride,
        adjustDepositAgainstDues: s.adjustDepositAgainstDues,
        refundUnusedAdvanceRent: s.refundUnusedAdvanceRent,
        settlementAction: s.settlementAction,
        paymentMethod: s.paymentMethod,
        transactionReference: s.transactionReference,
        allowPartialCollection: s.allowPartialCollection,
        carryForwardExcessAsCredit: s.carryForwardExcessAsCredit
      });
      _pgVacateModalState = null;
      closePgDynamicModal('modalPgVacateBed');
      toast(`Checkout completed (${res.vacateRecord.vacateNumber}). ${res.bed.bedNumber} is now Vacant!`, 'success');
      renderPgTenantsPanel();
    } catch (err) {
      toast(err.message || 'Checkout failed', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Confirm & Vacate Bed'; }
    }
  };

  window.openPgVacateDetailsModal = function (vacateId) {
    const rec = (svc().state.pgVacates || []).find(v => v.id === vacateId);
    if (!rec) return;
    const sb = rec.settlementBreakdown || {};
    openPgDynamicModal(
      'modalPgVacateDetails',
      `Checkout Settlement — ${esc(rec.vacateNumber || rec.id)}`,
      `
        <div class="pg-profile-kv-grid" style="margin-bottom:12px;">
          <div class="pg-profile-kv"><span>Tenant</span><strong>${esc(rec.tenantName)}</strong></div>
          <div class="pg-profile-kv"><span>PG • Room • Bed</span><strong>${esc(rec.pgName)} • Rm ${esc(rec.roomNumber)} • ${esc(rec.bedNumber)}</strong></div>
          <div class="pg-profile-kv"><span>Move-In → Vacate</span><strong>${esc(rec.moveInDate || '—')} → ${esc(rec.vacatingDate)}</strong></div>
          <div class="pg-profile-kv"><span>Reason</span><strong>${esc(rec.reason || '—')}</strong></div>
          <div class="pg-profile-kv"><span>Prorated Final Rent</span><strong>${formatInr(sb.currentMonthRentDue ?? rec.proratedCurrentMonthRent)}</strong></div>
          <div class="pg-profile-kv"><span>Previous Bills Due</span><strong>${formatInr(sb.previousBillsDue)}</strong></div>
          <div class="pg-profile-kv"><span>Electricity + Water + Other</span><strong>${formatInr((sb.electricityCharge || 0) + (sb.waterCharge || 0) + (sb.otherCharges || 0))}</strong></div>
          <div class="pg-profile-kv"><span>Total Gross Dues</span><strong>${formatInr(sb.totalGrossDues)}</strong></div>
          <div class="pg-profile-kv"><span>Advance Applied / Refunded</span><strong>${formatInr(sb.advanceAndCreditsAppliedToDues)} / ${formatInr(rec.refundedAdvanceAmount)}</strong></div>
          <div class="pg-profile-kv"><span>Deposit Adjusted / Refunded</span><strong>${formatInr(sb.depositAdjustedToDues)} / ${formatInr(rec.refundedDepositAmount)}</strong></div>
          <div class="pg-profile-kv"><span>Collected at Checkout</span><strong>${formatInr(rec.collectedAmount)}</strong></div>
          <div class="pg-profile-kv"><span>Method &amp; Ref</span><strong>${esc(rec.paymentMethod || '—')}${rec.transactionReference ? ` (${esc(rec.transactionReference)})` : ''}</strong></div>
        </div>
        ${rec.ownerNotes ? `<div style="font-size:0.82rem;color:#475569;"><strong>Notes:</strong> ${esc(rec.ownerNotes)}</div>` : ''}
      `,
      `<button type="button" class="pg-btn pg-btn-primary" onclick="closePgDynamicModal('modalPgVacateDetails')">Close</button>`
    );
  };

  function renderPgTenantsPanel() {
    const container = document.getElementById('pgTenantsWorkspace');
    if (!container) return;
    if (_pgTenantUiState.mode === 'register') {
      renderPgTenantRegistrationView(container);
    } else if (_pgTenantUiState.mode === 'profile') {
      renderPgTenantProfileView(container);
    } else {
      renderPgTenantsListView(container);
    }
  }

  window.openPgEditTenantModal = function (tenantId) {
    const tenant = typeof svc().getHydratedPgTenantProfile === 'function'
      ? svc().getHydratedPgTenantProfile(tenantId)
      : (svc().state.pgTenants || []).find(t => t.id === tenantId);
    if (!tenant) return;
    document.getElementById('pgEditTenantId').value = tenant.id;
    document.getElementById('pgEditTenantName').value = tenant.name || '';
    document.getElementById('pgEditTenantMobile').value = tenant.mobileNumber || tenant.mobile || '';
    document.getElementById('pgEditTenantEmail').value = tenant.email || '';
    document.getElementById('pgEditTenantGender').value = tenant.gender || 'Male';
    document.getElementById('pgEditTenantOccupation').value = tenant.occupation || '';
    document.getElementById('pgEditTenantFamilyMembers').value = tenant.totalMembers || 1;
    document.getElementById('pgEditTenantEmergency').value = tenant.emergencyContact || '';
    document.getElementById('pgEditTenantMoveIn').value = tenant.moveInDate || todayIsoDate();
    document.getElementById('pgEditTenantAddress').value = tenant.currentAddress || '';
    const idSel = document.getElementById('pgEditTenantIdType');
    const nextIdType = tenant.idProofType && tenant.idProofType !== 'None' && tenant.idProofType !== 'none'
      ? tenant.idProofType
      : 'Aadhaar Card';
    if (idSel) {
      const opt = Array.from(idSel.options).find(o => o.value.toLowerCase() === nextIdType.toLowerCase());
      idSel.value = opt ? opt.value : 'Aadhaar Card';
    }
    document.getElementById('pgEditTenantIdNumber').value = (tenant.documentNumber && tenant.documentNumber !== '—' && tenant.documentNumber !== 'Restricted')
      ? tenant.documentNumber
      : '';
    if (typeof window.openModal === 'function') window.openModal('modalPgEditTenant');
  };

  window.handlePgEditTenantSubmit = async function (e) {
    e.preventDefault();
    const tenantId = document.getElementById('pgEditTenantId').value;
    const btn = document.getElementById('pgEditTenantSaveBtn');
    if (btn) { btn.disabled = true; btn.textContent = 'Saving...'; }

    try {
      const updated = await svc().updatePgTenantDetails(tenantId, {
        name: document.getElementById('pgEditTenantName').value,
        mobile: document.getElementById('pgEditTenantMobile').value,
        email: document.getElementById('pgEditTenantEmail').value,
        gender: document.getElementById('pgEditTenantGender').value,
        occupation: document.getElementById('pgEditTenantOccupation').value,
        totalMembers: document.getElementById('pgEditTenantFamilyMembers').value,
        emergencyContact: document.getElementById('pgEditTenantEmergency').value,
        moveInDate: document.getElementById('pgEditTenantMoveIn').value,
        currentAddress: document.getElementById('pgEditTenantAddress').value,
        idProofType: document.getElementById('pgEditTenantIdType').value,
        documentNumber: document.getElementById('pgEditTenantIdNumber').value
      });
      if (typeof window.closeModal === 'function') window.closeModal('modalPgEditTenant');
      toast(`Updated details for ${updated.name}!`, 'success');
    } catch (err) {
      toast(err.message || 'Failed to update tenant details', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Save Changes'; }
    }
  };

  window.handlePgRecordPaymentMethodChange = function (methodVal) {
    const wrap = document.getElementById('pgRecordPaymentTxnRefGroup');
    const lbl = document.getElementById('pgRecordPaymentTxnRefLabel');
    const inp = document.getElementById('pgRecordPaymentTxnRef');
    if (!wrap) return;

    if (methodVal === 'Cash') {
      wrap.style.display = 'none';
      if (inp) { inp.value = ''; inp.required = false; }
    } else if (methodVal === 'UPI') {
      wrap.style.display = '';
      if (lbl) lbl.innerHTML = 'Transaction ID / UTR <span style="color:#EF4444;">*</span>';
      if (inp) { inp.placeholder = 'Enter mandatory UPI UTR'; inp.required = true; }
    } else if (methodVal === 'Bank Transfer') {
      wrap.style.display = '';
      if (lbl) lbl.textContent = 'Transaction Reference (Optional)';
      if (inp) { inp.placeholder = 'Optional Bank Reference ID'; inp.required = false; }
    } else {
      wrap.style.display = '';
      if (lbl) lbl.textContent = 'Reference (Optional)';
      if (inp) { inp.placeholder = 'Optional Reference'; inp.required = false; }
    }
  };

  window.openPgRecordPaymentModal = function (tenantId, category) {
    const tenant = (svc().state.pgTenants || []).find(t => t.id === tenantId);
    if (!tenant) return;
    const isDeposit = category === 'security_deposit';
    const rem = isDeposit
      ? Math.max(0, Number(tenant.securityDepositAmount || 0) - Number(tenant.securityDepositPaidAmount || 0))
      : Math.max(0, Number(tenant.advanceDueAmount || 0) - Number(tenant.advancePaidAmount || 0));

    document.getElementById('pgRecordPaymentTenantId').value = tenant.id;
    document.getElementById('pgRecordPaymentCategory').value = isDeposit ? 'security_deposit' : 'advance_rent';
    document.getElementById('pgRecordPaymentTitle').textContent = isDeposit ? 'Record Security Deposit Payment' : 'Record Advance Rent Payment';
    document.getElementById('pgRecordPaymentHint').innerHTML = `
      <div class="pg-alert-banner pg-alert-info">
        Tenant: <strong>${esc(tenant.name)}</strong> • Remaining ${isDeposit ? 'Deposit' : 'Advance'} Balance: <strong>${formatInr(rem)}</strong>
      </div>
    `;
    document.getElementById('pgRecordPaymentAmount').value = rem > 0 ? rem : (isDeposit ? Number(tenant.securityDepositAmount || 0) : Number(tenant.monthlyRent || 0));
    document.getElementById('pgRecordPaymentDate').value = todayIsoDate();
    document.getElementById('pgRecordPaymentMethod').value = 'UPI';
    document.getElementById('pgRecordPaymentTxnRef').value = '';
    document.getElementById('pgRecordPaymentNotes').value = '';
    window.handlePgRecordPaymentMethodChange('UPI');
    if (typeof window.openModal === 'function') window.openModal('modalPgRecordPayment');
  };

  window.handlePgRecordPaymentSubmit = async function (e) {
    e.preventDefault();
    const btn = document.getElementById('pgRecordPaymentSaveBtn');
    if (btn) { btn.disabled = true; btn.textContent = 'Recording...'; }

    try {
      const res = await svc().recordPgTenantPayment({
        pgTenantId: document.getElementById('pgRecordPaymentTenantId').value,
        paymentCategory: document.getElementById('pgRecordPaymentCategory').value,
        amount: document.getElementById('pgRecordPaymentAmount').value,
        paymentDate: document.getElementById('pgRecordPaymentDate').value,
        paymentMethod: document.getElementById('pgRecordPaymentMethod').value,
        transactionReference: document.getElementById('pgRecordPaymentTxnRef').value,
        notes: document.getElementById('pgRecordPaymentNotes').value
      });
      if (typeof window.closeModal === 'function') window.closeModal('modalPgRecordPayment');
      toast(`Recorded ${formatInr(res.payment.amount)} for ${res.tenant.name}!`, 'success');
    } catch (err) {
      toast(err.message || 'Failed to record payment', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Record Payment'; }
    }
  };

  window.handlePgToggleTenantLoginStatus = async function (tenantId, nextStatus) {
    try {
      const updated = await svc().togglePgTenantLoginStatus(tenantId, nextStatus);
      toast(`Tenant app login ${updated.loginStatus === 'disabled' ? 'disabled' : 'enabled'} for ${updated.name}.`, 'info');
    } catch (err) {
      toast(err.message || 'Failed to update tenant login status', 'error');
    }
  };

  // =========================================================================
  // PG SETTINGS & OWNER PROFILE
  // =========================================================================
  function populatePgSettingsForm() {
    const s = svc().state.pgSettings || {};
    const pg = svc().state.activePgProperty;
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    setVal('pgSettingsBusinessName', s.businessName || (pg ? pg.name : ''));
    setVal('pgSettingsPhone', s.phone || '');
    setVal('pgSettingsAddress', s.address || (pg ? pg.address : ''));
    setVal('pgSettingsUpiId', s.upiId || '');
    setVal('pgSettingsNoticeDays', s.noticePeriodDays != null ? s.noticePeriodDays : 30);
    setVal('pgSettingsInstructions', s.paymentInstructions || 'Please pay PG monthly rent by the 5th of every month.');
  }

  window.handleSavePgSettings = async function (e) {
    e.preventDefault();
    const btn = document.getElementById('pgSaveSettingsBtn');
    if (btn) { btn.disabled = true; btn.textContent = 'Saving...'; }

    try {
      await svc().savePgSettings({
        businessName: document.getElementById('pgSettingsBusinessName').value,
        phone: document.getElementById('pgSettingsPhone').value,
        address: document.getElementById('pgSettingsAddress').value,
        upiId: document.getElementById('pgSettingsUpiId').value,
        noticePeriodDays: document.getElementById('pgSettingsNoticeDays').value,
        paymentInstructions: document.getElementById('pgSettingsInstructions').value
      });
      toast('PG settings saved successfully!', 'success');
    } catch (err) {
      toast(err.message || 'Failed to save PG settings', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Save PG Settings'; }
    }
  };

  function renderPgProfilePanel() {
    const user = getCurrentUser();
    const cfg = getOwnerBusinessConfig();

    const nameInput = document.getElementById('pgProfileName');
    const emailInput = document.getElementById('pgProfileEmail');
    const bizProp = document.getElementById('pgProfileBizProperty');
    const bizPg = document.getElementById('pgProfileBizPg');
    const defSelect = document.getElementById('pgProfileDefaultBusiness');

    if (nameInput) nameInput.value = (user && user.displayName) || '';
    if (emailInput) emailInput.value = (user && user.email) || '';
    if (bizProp) bizProp.checked = cfg.businessTypes.includes('property');
    if (bizPg) bizPg.checked = cfg.businessTypes.includes('pg');
    if (defSelect) defSelect.value = cfg.defaultBusiness || 'pg';
  }

  window.handleSavePgProfile = async function (e) {
    e.preventDefault();
    const name = document.getElementById('pgProfileName').value.trim();
    const propChecked = document.getElementById('pgProfileBizProperty').checked;
    const pgChecked = document.getElementById('pgProfileBizPg').checked;
    let defaultBusiness = document.getElementById('pgProfileDefaultBusiness').value;

    const types = [];
    if (propChecked) types.push('property');
    if (pgChecked) types.push('pg');
    if (types.length === 0) {
      toast('Please select at least one business type.', 'error');
      return;
    }
    if (!types.includes(defaultBusiness)) {
      defaultBusiness = types[0];
    }

    if (typeof window.saveOwnerBusinessConfiguration === 'function') {
      await window.saveOwnerBusinessConfiguration({
        name,
        businessTypes: types,
        defaultBusiness
      });
      toast('Owner profile & business preferences updated!', 'success');
      renderPgHeader();
    }
  };

  // =========================================================================
  // PHASE 4: PG MONTHLY BILLING, PAYMENT COLLECTION & PDF RECEIPTS
  // =========================================================================
  let _pgBillingUiState = {
    pgFilter: 'active',
    monthFilter: 'all',
    statusFilter: 'all',
    search: ''
  };
  let _isRecordingPgBillPayment = false;
  let _isGeneratingPgBills = false;

  function currentBillingMonthIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  function formatBillMonthLabel(ym) {
    if (!ym || !/^\d{4}-\d{2}$/.test(String(ym))) return String(ym || '—');
    const [y, m] = String(ym).split('-').map(Number);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[(m - 1) % 12] || ''} ${y}`;
  }

  function getFilteredPgBillsAndSummary() {
    const pgState = svc().state;
    const activePg = pgState.activePgProperty;
    const resolvedPg = _pgBillingUiState.pgFilter === 'active'
      ? (activePg ? activePg.id : 'all')
      : _pgBillingUiState.pgFilter;

    const summary = typeof svc().computePgBillingSummary === 'function'
      ? svc().computePgBillingSummary(resolvedPg, _pgBillingUiState.monthFilter)
      : {
          totalBills: 0, totalRentBilled: 0, totalPreviousDue: 0, totalPayable: 0,
          totalCollected: 0, totalOutstanding: 0, paidCount: 0, partialCount: 0, unpaidCount: 0,
          monthlyRentCollectedAllTime: 0, advanceRentReceived: 0, totalSecurityDepositsHeld: 0, decoratedBills: []
        };

    const q = String(_pgBillingUiState.search || '').trim().toLowerCase();
    const stFilter = String(_pgBillingUiState.statusFilter || 'all').toLowerCase();

    const filteredBills = (summary.decoratedBills || []).filter(b => {
      if (stFilter !== 'all' && String(b.paymentStatus || '').toLowerCase() !== stFilter) return false;
      if (q) {
        const hay = `${b.tenantName || ''} ${b.billNumber || ''} ${b.tenantMobile || ''} ${b.roomNumber || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => (b.billingMonth || '').localeCompare(a.billingMonth || '') || (b.billNumber || '').localeCompare(a.billNumber || ''));

    return { resolvedPg, summary, filteredBills };
  }

  function renderPgBillsTableMarkup(bills, pgNameMap) {
    if (!bills || bills.length === 0) {
      return `
        <div class="pg-empty-box" style="padding:36px 20px;">
          <div style="font-weight:700;font-size:1rem;color:#0F172A;margin-bottom:6px;">No PG Monthly Bills Found</div>
          <p style="font-size:0.86rem;color:#64748B;margin-bottom:14px;">Generate monthly rent bills for active occupied PG tenants or adjust your filters.</p>
          <button type="button" class="pg-btn pg-btn-primary" onclick="openPgGenerateBillModal()">+ Generate Monthly Bills</button>
        </div>
      `;
    }

    return `
      <div class="pg-table-wrap">
        <table class="pg-table">
          <thead>
            <tr>
              <th>Bill &amp; Month</th>
              <th>Tenant</th>
              <th>PG • Room • Bed</th>
              <th>Food &amp; Sharing</th>
              <th>Current + Prev Due</th>
              <th>Total / Paid / Rem</th>
              <th>Status</th>
              <th style="text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${bills.map(b => {
              const pgLabel = pgNameMap[b.pgId] || b.pgName || 'PG';
              const foodCls = b.foodPreference === 'With Food' ? 'pg-status-paid' : (b.foodPreference === 'Without Food' ? 'pg-status-partial' : 'pg-status-pending');
              const isPaid = b.paymentStatus === 'paid' || b.remainingAmount <= 0;
              return `
                <tr>
                  <td>
                    <div style="font-weight:700;font-family:monospace;color:#0F172A;cursor:pointer;" onclick="openPgBillDetailsModal('${esc(b.id)}')">${esc(b.billNumber)}</div>
                    <div style="font-size:0.75rem;color:#64748B;">${esc(formatBillMonthLabel(b.billingMonth))} • Due ${esc(b.dueDate || '—')}</div>
                  </td>
                  <td>
                    <div style="font-weight:700;color:#0F172A;cursor:pointer;" onclick="openPgTenantBillingHistory('${esc(b.pgTenantId)}')">${esc(b.tenantName)}</div>
                    <div style="font-size:0.75rem;color:#64748B;">${esc(b.tenantMobile || '—')}</div>
                  </td>
                  <td>
                    <div style="font-weight:600;color:#1E293B;">${esc(pgLabel)}</div>
                    <div style="font-size:0.75rem;color:#4F46E5;font-weight:700;">Room ${esc(b.roomNumber || '—')} • ${esc(b.bedNumber || '—')}</div>
                  </td>
                  <td>
                    <div><span class="pg-status-badge ${foodCls}">${esc(b.foodPreference || '—')}</span></div>
                    <div style="font-size:0.74rem;color:#64748B;margin-top:3px;">${esc(b.sharingType || '—')}</div>
                  </td>
                  <td>
                    <div style="font-weight:700;color:#0F172A;">${formatInr(b.currentRent)}</div>
                    <div style="font-size:0.74rem;color:${Number(b.previousDue) > 0 ? '#D97706' : '#64748B'};">+ Prev Due: ${formatInr(b.previousDue)}</div>
                  </td>
                  <td>
                    <div style="font-weight:800;color:#0F172A;">${formatInr(b.totalPayable)}</div>
                    <div style="font-size:0.74rem;color:#15803D;">Paid: ${formatInr(b.totalPaymentAllocated ?? b.paidAmount)}</div>
                    <div style="font-size:0.74rem;font-weight:700;color:${b.remainingAmount > 0 ? '#DC2626' : '#64748B'};">Rem: ${formatInr(b.remainingAmount)}</div>
                  </td>
                  <td>${paymentBadgeHtml(b.paymentStatus)}</td>
                  <td style="text-align:right;white-space:nowrap;">
                    <button type="button" class="pg-btn pg-btn-secondary" style="padding:5px 9px;font-size:0.76rem;" onclick="openPgBillDetailsModal('${esc(b.id)}')">View</button>
                    ${isPaid ? '' : `<button type="button" class="pg-btn pg-btn-primary" style="padding:5px 9px;font-size:0.76rem;" onclick="openPgCollectBillPaymentModal('${esc(b.id)}')">Pay</button>`}
                    <button type="button" class="pg-btn pg-btn-secondary" style="padding:5px 9px;font-size:0.76rem;" onclick="previewPgBillPdf('${esc(b.id)}')">PDF</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderPgBillingPanel() {
    const container = document.getElementById('pgBillingWorkspace');
    if (!container) return;

    const pgState = svc().state;
    const pgProps = pgState.pgProperties || [];
    if (pgProps.length === 0) {
      container.innerHTML = `
        <div class="pg-placeholder-card">
          <div class="pg-placeholder-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          </div>
          <h2 style="font-family:var(--font-heading);font-size:1.25rem;font-weight:800;">Add a PG Property First</h2>
          <p style="max-width:480px;font-size:0.9rem;color:#64748B;">Create a PG property, rooms, beds, and tenants before generating monthly PG rent bills.</p>
          <button type="button" class="pg-btn pg-btn-primary" onclick="navigatePgRoute('add-property')">+ Add PG Property</button>
        </div>
      `;
      return;
    }

    const pgNameMap = {};
    pgProps.forEach(p => { pgNameMap[p.id] = p.name; });

    const { resolvedPg, summary, filteredBills } = getFilteredPgBillsAndSummary();
    const monthsSet = new Set([currentBillingMonthIso()]);
    (pgState.pgBills || []).forEach(b => {
      if ((resolvedPg === 'all' || b.pgId === resolvedPg) && b.billingMonth) {
        monthsSet.add(b.billingMonth);
      }
    });
    const monthOptions = Array.from(monthsSet).sort((a, b) => b.localeCompare(a));

    // Tenant-wise Outstanding List (deduplicated per tenant from decorated latest bill!)
    const allPgBills = (pgState.pgBills || []).filter(b => (resolvedPg === 'all' || b.pgId === resolvedPg) && b.status !== 'cancelled');
    const decoratedAll = typeof svc().decorateAllPgBills === 'function' ? svc().decorateAllPgBills(allPgBills) : [];
    const latestByTenant = new Map();
    decoratedAll.forEach(b => {
      const prev = latestByTenant.get(b.pgTenantId);
      if (!prev || String(b.billingMonth).localeCompare(String(prev.billingMonth)) >= 0) {
        latestByTenant.set(b.pgTenantId, b);
      }
    });
    const outstandingTenants = Array.from(latestByTenant.values()).filter(b => Number(b.remainingAmount || 0) > 0);

    container.innerHTML = `
      <div class="pg-panel-header">
        <div>
          <div class="pg-panel-title">PG Monthly Billing &amp; Payment Collection</div>
          <div class="pg-panel-sub">Individual food-wise tenant rent invoices, carried-forward dues, payment receipts &amp; separate ledger summaries.</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="pg-btn pg-btn-secondary" onclick="RentoraPGBillingPDF.downloadPgSummaryPdf()">Download PG Summary PDF</button>
          <button type="button" class="pg-btn pg-btn-primary" onclick="openPgGenerateBillModal()">+ Generate Monthly Bills</button>
        </div>
      </div>

      <!-- Billing Summary KPIs -->
      <div class="pg-billing-kpi-grid">
        <div class="pg-finance-pill-card">
          <div>
            <div class="pg-finance-pill-label">Rent Billed (${_pgBillingUiState.monthFilter === 'all' ? 'All Months' : esc(formatBillMonthLabel(_pgBillingUiState.monthFilter))})</div>
            <div class="pg-finance-pill-value">${formatInr(summary.totalRentBilled)}</div>
          </div>
          <span class="pg-status-badge pg-badge-indigo">${summary.totalBills} Bills</span>
        </div>
        <div class="pg-finance-pill-card">
          <div>
            <div class="pg-finance-pill-label">Rent Collected</div>
            <div class="pg-finance-pill-value pg-val-green">${formatInr(summary.totalCollected)}</div>
          </div>
          <span class="pg-status-badge pg-status-paid">Monthly Rent</span>
        </div>
        <div class="pg-finance-pill-card">
          <div>
            <div class="pg-finance-pill-label">Outstanding Due</div>
            <div class="pg-finance-pill-value pg-val-orange">${formatInr(summary.totalOutstanding)}</div>
          </div>
          <span class="pg-status-badge pg-status-pending">${outstandingTenants.length} Tenants</span>
        </div>
        <div class="pg-finance-pill-card">
          <div>
            <div class="pg-finance-pill-label">Bill Status Breakdown</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;">
              <span class="pg-status-badge pg-status-paid">${summary.paidCount} Paid</span>
              <span class="pg-status-badge pg-status-partial">${summary.partialCount} Partial</span>
              <span class="pg-status-badge pg-status-unpaid">${summary.unpaidCount} Unpaid</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Strict Financial Separation Strip -->
      <div class="pg-billing-separation-strip">
        <div class="pg-sep-item">
          <span>Monthly Rent Collected (Phase 4)</span>
          <strong class="pg-val-green">${formatInr(summary.monthlyRentCollectedAllTime)}</strong>
        </div>
        <div class="pg-sep-item">
          <span>Advance Rent Held (Phase 3 Separate)</span>
          <strong style="color:#4F46E5;">${formatInr(summary.advanceRentReceived)}</strong>
        </div>
        <div class="pg-sep-item">
          <span>Security Deposits Held (Escrow — Not Rent Income)</span>
          <strong class="pg-val-purple">${formatInr(summary.totalSecurityDepositsHeld)}</strong>
        </div>
      </div>

      <!-- Pending Tenant App Payment Verifications -->
      ${renderPgPendingPaymentsSectionMarkup(resolvedPg)}

      <!-- Filters & Bills Table -->
      <div class="pg-card" style="margin-bottom:18px;">
        <div class="pg-billing-filters-bar">
          <input type="search" id="pgBillingSearchInput" class="form-control" placeholder="Search tenant name, mobile, bill no., room..." value="${esc(_pgBillingUiState.search)}" oninput="updatePgBillingFilter('search', this.value)">
          <select id="pgBillingPgFilter" class="form-control" onchange="updatePgBillingFilter('pgFilter', this.value)">
            <option value="all" ${resolvedPg === 'all' ? 'selected' : ''}>All PG Properties</option>
            ${pgProps.map(pg => `<option value="${esc(pg.id)}" ${resolvedPg === pg.id ? 'selected' : ''}>${esc(pg.name)}</option>`).join('')}
          </select>
          <select id="pgBillingMonthFilter" class="form-control" onchange="updatePgBillingFilter('monthFilter', this.value)">
            <option value="all" ${_pgBillingUiState.monthFilter === 'all' ? 'selected' : ''}>All Billing Months</option>
            ${monthOptions.map(m => `<option value="${esc(m)}" ${_pgBillingUiState.monthFilter === m ? 'selected' : ''}>${esc(formatBillMonthLabel(m))}</option>`).join('')}
          </select>
          <select id="pgBillingStatusFilter" class="form-control" onchange="updatePgBillingFilter('statusFilter', this.value)">
            <option value="all" ${_pgBillingUiState.statusFilter === 'all' ? 'selected' : ''}>All Statuses</option>
            <option value="paid" ${_pgBillingUiState.statusFilter === 'paid' ? 'selected' : ''}>Paid</option>
            <option value="partial" ${_pgBillingUiState.statusFilter === 'partial' ? 'selected' : ''}>Partial</option>
            <option value="unpaid" ${_pgBillingUiState.statusFilter === 'unpaid' ? 'selected' : ''}>Unpaid</option>
          </select>
        </div>
        <div id="pgBillingTableWrap" style="margin-top:16px;">
          ${renderPgBillsTableMarkup(filteredBills, pgNameMap)}
        </div>
      </div>

      <!-- Tenant-Wise Outstanding Dues Card -->
      <div class="pg-card">
        <div class="pg-card-header">
          <div>
            <div class="pg-card-title">Tenant-Wise Outstanding Balances (${outstandingTenants.length})</div>
            <div class="pg-card-subtitle">Direct one-click actions to inspect itemized bills and collect payments.</div>
          </div>
        </div>
        ${outstandingTenants.length === 0 ? `<div class="pg-empty-box">All billed tenants are settled! Zero pending monthly rent dues.</div>` : `
          <div class="pg-outstanding-grid">
            ${outstandingTenants.map(b => `
              <div class="pg-outstanding-tile">
                <div>
                  <div style="font-weight:800;color:#0F172A;">${esc(b.tenantName)}</div>
                  <div style="font-size:0.78rem;color:#64748B;">${esc(pgNameMap[b.pgId] || b.pgName)} • Room ${esc(b.roomNumber)} (${esc(b.bedNumber)})</div>
                  <div style="font-size:0.76rem;color:#4F46E5;font-weight:600;margin-top:2px;">${esc(b.foodPreference)} • Latest: ${esc(formatBillMonthLabel(b.billingMonth))}</div>
                </div>
                <div style="text-align:right;">
                  <div style="font-family:var(--font-heading);font-size:1.15rem;font-weight:800;color:#DC2626;">${formatInr(b.remainingAmount)}</div>
                  <div style="display:flex;gap:6px;margin-top:6px;justify-content:flex-end;">
                    <button type="button" class="pg-btn pg-btn-secondary" style="padding:4px 8px;font-size:0.74rem;" onclick="openPgBillDetailsModal('${esc(b.id)}')">Bill</button>
                    <button type="button" class="pg-btn pg-btn-primary" style="padding:4px 10px;font-size:0.74rem;" onclick="openPgCollectBillPaymentModal('${esc(b.id)}')">Collect</button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;
  }

  window.updatePgBillingFilter = function (field, value) {
    _pgBillingUiState[field] = value;
    if (field === 'search') {
      const wrap = document.getElementById('pgBillingTableWrap');
      if (wrap) {
        const pgNameMap = {};
        (svc().state.pgProperties || []).forEach(p => { pgNameMap[p.id] = p.name; });
        const { filteredBills } = getFilteredPgBillsAndSummary();
        wrap.innerHTML = renderPgBillsTableMarkup(filteredBills, pgNameMap);
        return;
      }
    }
    renderPgBillingPanel();
  };

  window.openPgGenerateBillModal = function (prefillTenantId) {
    const pgProps = svc().state.pgProperties || [];
    if (pgProps.length === 0) {
      toast('Please add a PG property first.', 'error');
      return;
    }
    const activePg = svc().state.activePgProperty || pgProps[0];
    const pgSel = document.getElementById('pgGenBillPgSelect');
    if (pgSel) {
      pgSel.innerHTML = pgProps.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
      if (prefillTenantId) {
        const t = (svc().state.pgTenants || []).find(x => x.id === prefillTenantId);
        if (t) pgSel.value = t.pgId;
      } else {
        pgSel.value = activePg.id;
      }
    }

    const month = currentBillingMonthIso();
    document.getElementById('pgGenBillMonth').value = month;
    document.getElementById('pgGenBillDate').value = todayIsoDate();
    document.getElementById('pgGenBillDueDate').value = `${month}-10`;
    document.getElementById('pgGenBillMode').value = prefillTenantId ? 'single' : 'all';

    window.refreshPgGenerateBillPreview(prefillTenantId);
    if (typeof window.openModal === 'function') window.openModal('modalPgGenerateBill');
  };

  window.refreshPgGenerateBillPreview = function (prefillTenantId) {
    const pgId = document.getElementById('pgGenBillPgSelect')?.value;
    const billingMonth = document.getElementById('pgGenBillMonth')?.value || currentBillingMonthIso();
    const mode = document.getElementById('pgGenBillMode')?.value || 'all';
    const singleWrap = document.getElementById('pgGenBillSingleTenantWrap');
    const tenantSel = document.getElementById('pgGenBillTenantSelect');
    const previewBox = document.getElementById('pgGenBillPreviewBox');
    const submitBtn = document.getElementById('pgGenBillSubmitBtn');

    if (singleWrap) singleWrap.style.display = mode === 'single' ? 'block' : 'none';
    const eligible = svc().getEligiblePgTenantsForBilling(pgId);

    if (tenantSel) {
      const prevSelected = prefillTenantId || tenantSel.value;
      tenantSel.innerHTML = eligible.length === 0
        ? `<option value="">No eligible occupied tenants in this PG</option>`
        : eligible.map(t => `<option value="${esc(t.id)}">${esc(t.name)} (Room ${esc(t.roomNumber)} • ${esc(t.bedNumber)} • ${formatInr(t.applicableMonthlyRent ?? t.monthlyRent)}/mo • ${esc(t.foodPreference || '')})</option>`).join('');
      if (prevSelected && eligible.some(t => t.id === prevSelected)) {
        tenantSel.value = prevSelected;
      }
    }

    const targets = mode === 'single'
      ? eligible.filter(t => t.id === (tenantSel ? tenantSel.value : ''))
      : eligible;
    const existingForMonth = (svc().state.pgBills || []).filter(b => b.pgId === pgId && b.billingMonth === billingMonth && b.status !== 'cancelled');
    const existingTenantIds = new Set(existingForMonth.map(b => b.pgTenantId));
    const readyList = targets.filter(t => !existingTenantIds.has(t.id));
    const skipCount = targets.length - readyList.length;

    let totalNewRent = 0;
    let totalCarriedDue = 0;
    readyList.forEach(t => {
      totalNewRent += Number(t.applicableMonthlyRent ?? t.monthlyRent ?? 0);
      totalCarriedDue += svc().calculatePgPreviousDue(t.id, billingMonth).previousDue;
    });

    if (previewBox) {
      if (eligible.length === 0) {
        previewBox.className = 'pg-alert-banner pg-alert-warn';
        previewBox.innerHTML = 'No active tenants with occupied beds found in this PG property. Vacant beds and inactive tenants are excluded.';
      } else if (readyList.length === 0) {
        previewBox.className = 'pg-alert-banner pg-alert-warn';
        previewBox.innerHTML = `All ${targets.length} selected tenant(s) already have bills for <strong>${esc(formatBillMonthLabel(billingMonth))}</strong>. Duplicate bills are automatically blocked.`;
      } else {
        previewBox.className = 'pg-alert-banner pg-alert-info';
        previewBox.innerHTML = `
          Ready to generate <strong>${readyList.length}</strong> monthly bill(s) for <strong>${esc(formatBillMonthLabel(billingMonth))}</strong>
          ${skipCount > 0 ? `(${skipCount} duplicate(s) skipped)` : ''}.<br>
          Current Rent Snapshot: <strong>${formatInr(totalNewRent)}</strong> + Previous Due Carry-Forward: <strong>${formatInr(totalCarriedDue)}</strong> = Total Payable: <strong>${formatInr(totalNewRent + totalCarriedDue)}</strong>
        `;
      }
    }

    if (submitBtn) {
      submitBtn.disabled = readyList.length === 0;
    }
  };

  window.handlePgGenerateBillSubmit = async function (e) {
    e.preventDefault();
    if (_isGeneratingPgBills) return;

    const pgId = document.getElementById('pgGenBillPgSelect').value;
    const billingMonth = document.getElementById('pgGenBillMonth').value;
    const mode = document.getElementById('pgGenBillMode').value;
    const billDate = document.getElementById('pgGenBillDate').value;
    const dueDate = document.getElementById('pgGenBillDueDate').value;
    const tenantId = document.getElementById('pgGenBillTenantSelect').value;

    const eligible = svc().getEligiblePgTenantsForBilling(pgId);
    const existingIds = new Set((svc().state.pgBills || []).filter(b => b.pgId === pgId && b.billingMonth === billingMonth).map(b => b.pgTenantId));
    const toGenerateCount = mode === 'single'
      ? (eligible.some(t => t.id === tenantId && !existingIds.has(t.id)) ? 1 : 0)
      : eligible.filter(t => !existingIds.has(t.id)).length;

    if (mode === 'all' && toGenerateCount > 1) {
      if (!confirm(`Confirm generating ${toGenerateCount} monthly rent bills for ${formatBillMonthLabel(billingMonth)}?`)) {
        return;
      }
    }

    const btn = document.getElementById('pgGenBillSubmitBtn');
    _isGeneratingPgBills = true;
    if (btn) { btn.disabled = true; btn.textContent = 'Generating...'; }

    try {
      if (mode === 'single') {
        const bill = await svc().generatePgBillForTenant({ pgId, pgTenantId: tenantId, billingMonth, billDate, dueDate });
        if (typeof window.closeModal === 'function') window.closeModal('modalPgGenerateBill');
        toast(`Generated bill ${bill.billNumber} for ${bill.tenantName}!`, 'success');
      } else {
        const res = await svc().generateBulkPgBills({ pgId, billingMonth, billDate, dueDate });
        if (typeof window.closeModal === 'function') window.closeModal('modalPgGenerateBill');
        toast(`Generated ${res.generated.length} monthly bill(s)${res.skippedExisting.length > 0 ? ` (${res.skippedExisting.length} existing skipped)` : ''}!`, 'success');
      }
      _pgBillingUiState.monthFilter = billingMonth;
      renderPgBillingPanel();
    } catch (err) {
      toast(err.message || 'Failed to generate PG bill(s)', 'error');
    } finally {
      _isGeneratingPgBills = false;
      if (btn) { btn.disabled = false; btn.textContent = 'Generate Bill(s)'; }
    }
  };

  window.openPgBillDetailsModal = function (billId) {
    const decorated = svc().decorateAllPgBills(svc().state.pgBills || []).find(b => b.id === billId);
    if (!decorated) {
      toast('PG bill not found.', 'error');
      return;
    }
    const pg = (svc().state.pgProperties || []).find(p => p.id === decorated.pgId);
    const payments = svc().getPgBillPayments(decorated.id);
    const titleEl = document.getElementById('modalPgBillDetailsTitle');
    const bodyEl = document.getElementById('modalPgBillDetailsBody');
    const footerEl = document.getElementById('modalPgBillDetailsFooter');

    if (titleEl) titleEl.textContent = `Bill ${decorated.billNumber} — ${formatBillMonthLabel(decorated.billingMonth)}`;
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;padding:12px 14px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;">
          <div>
            <div style="font-weight:800;font-size:1.05rem;color:#0F172A;">${esc(decorated.tenantName)}</div>
            <div style="font-size:0.8rem;color:#64748B;">${esc(decorated.tenantMobile || '—')} ${decorated.tenantEmail ? `• ${esc(decorated.tenantEmail)}` : ''}</div>
          </div>
          <div>${paymentBadgeHtml(decorated.paymentStatus)}</div>
        </div>

        <div class="pg-profile-kv-grid" style="margin-bottom:16px;">
          <div class="pg-profile-kv"><span>PG Property</span><strong>${esc(pg ? pg.name : decorated.pgName)}</strong></div>
          <div class="pg-profile-kv"><span>Room &amp; Bed</span><strong>Room ${esc(decorated.roomNumber)} • ${esc(decorated.bedNumber)}</strong></div>
          <div class="pg-profile-kv"><span>Sharing Type</span><strong>${esc(decorated.sharingType || '—')}</strong></div>
          <div class="pg-profile-kv"><span>Food Preference</span><strong>${esc(decorated.foodPreference || '—')}</strong></div>
          <div class="pg-profile-kv"><span>Billing Month</span><strong>${esc(formatBillMonthLabel(decorated.billingMonth))}</strong></div>
          <div class="pg-profile-kv"><span>Bill / Due Date</span><strong>${esc(decorated.billDate)} • Due ${esc(decorated.dueDate)}</strong></div>
          <div class="pg-profile-kv"><span>Applicable Monthly Rent</span><strong style="color:#4F46E5;">${formatInr(decorated.currentRent)}</strong></div>
          ${decorated.prorationDetails && Array.isArray(decorated.prorationDetails.segments) ? `<div class="pg-profile-kv" style="grid-column:1/-1;"><span>Same-Day Pro-Rata Split</span><strong style="font-size:0.82rem;color:#312E81;">${decorated.prorationDetails.segments.map(s => `${esc(s.startDate)}..${esc(s.endDate)} (${s.days}/${decorated.prorationDetails.totalDaysInMonth}d @ ${formatInr(s.monthlyRent)} = ${formatInr(s.proratedAmount)})`).join(' + ')}</strong></div>` : ''}
          ${Number(decorated.transferAdjustmentApplied || 0) > 0 ? `<div class="pg-profile-kv"><span>Transfer Prorated Adjustment</span><strong style="color:#D97706;">+ ${formatInr(decorated.transferAdjustmentApplied)}</strong></div>` : ''}
          <div class="pg-profile-kv"><span>Previous Due Carry-Forward</span><strong style="color:${decorated.previousDue > 0 ? '#D97706' : '#0F172A'};">${formatInr(decorated.previousDue)}</strong></div>
          ${Number(decorated.advanceCreditApplied || 0) > 0 ? `<div class="pg-profile-kv"><span>Transfer Advance Credit Adjusted</span><strong style="color:#4338CA;">- ${formatInr(decorated.advanceCreditApplied)}</strong></div>` : ''}
          <div class="pg-profile-kv"><span>Total Payable</span><strong style="font-size:1rem;">${formatInr(decorated.totalPayable)}</strong></div>
          <div class="pg-profile-kv"><span>Total Paid</span><strong style="color:#15803D;">${formatInr(decorated.totalPaymentAllocated ?? decorated.paidAmount)}</strong></div>
          <div class="pg-profile-kv" style="grid-column:1/-1;"><span>Remaining Balance</span><strong style="font-size:1.08rem;color:${decorated.remainingAmount > 0 ? '#DC2626' : '#15803D'};">${formatInr(decorated.remainingAmount)}</strong></div>
        </div>

        <div style="background:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;padding:12px 14px;">
          ${decorated.settledViaVacate ? `
            <div class="pg-alert-banner pg-alert-info" style="margin-bottom:10px;font-size:0.82rem;">
              Settled via Bed Vacate Checkout <strong>${esc(decorated.vacateSettlementNumber || decorated.vacateSettlementId || '')}</strong> (${formatInr(decorated.vacateSettledAmount)} reconciled).
            </div>
          ` : ''}
          <div style="font-weight:800;font-size:0.9rem;color:#0F172A;margin-bottom:8px;">Bill Payment History (${payments.length})</div>
          ${payments.length === 0 ? `<div class="pg-empty-box" style="padding:16px;">No payments collected against this bill yet.</div>` : `
            <div class="pg-table-wrap" style="background:#FFFFFF;border:1px solid #E2E8F0;border-radius:10px;overflow-x:auto;">
              <table class="pg-table">
                <thead>
                  <tr><th>Date</th><th>Receipt No.</th><th>Method</th><th>UTR / Reference</th><th>Amount</th><th style="text-align:right;">Receipt</th></tr>
                </thead>
                <tbody>
                  ${payments.map(p => `
                    <tr>
                      <td style="color:#0F172A;">${esc(p.paymentDate || '—')}</td>
                      <td style="font-family:monospace;font-weight:700;color:#0F172A;">${esc(p.receiptNumber || p.id)}</td>
                      <td style="color:#334155;">${esc(p.paymentMethod || '—')}</td>
                      <td style="font-family:monospace;font-size:0.78rem;color:#475569;">${esc(p.transactionReference || '—')}</td>
                      <td style="font-weight:700;color:#15803D;">${formatInr(p.amount)}</td>
                      <td style="text-align:right;">
                        <button type="button" class="pg-btn pg-btn-secondary" style="padding:4px 8px;font-size:0.74rem;" onclick="previewPgReceiptPdf('${esc(p.id)}')">Receipt</button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      `;
    }
    if (footerEl) {
      footerEl.innerHTML = `
        <button type="button" class="btn btn-secondary btn-sm" onclick="closeModal('modalPgBillDetails')">Close</button>
        <button type="button" class="btn btn-secondary btn-sm" onclick="openPgTenantBillingHistory('${esc(decorated.pgTenantId)}')">Full Tenant Ledger</button>
        <button type="button" class="btn btn-secondary btn-sm" onclick="previewPgBillPdf('${esc(decorated.id)}')">View / Download PDF</button>
        ${decorated.remainingAmount > 0 ? `<button type="button" class="btn btn-primary btn-sm" onclick="closeModal('modalPgBillDetails'); openPgCollectBillPaymentModal('${esc(decorated.id)}')">+ Record Payment</button>` : ''}
      `;
    }
    if (typeof window.openModal === 'function') window.openModal('modalPgBillDetails');
  };

  window.openPgTenantBillingHistory = function (pgTenantId) {
    const tenant = (svc().state.pgTenants || []).find(t => t.id === pgTenantId);
    const bills = typeof svc().getPgTenantBills === 'function' ? svc().getPgTenantBills(pgTenantId) : [];
    const titleEl = document.getElementById('modalPgTenantBillingHistoryTitle');
    const bodyEl = document.getElementById('modalPgTenantBillingHistoryBody');

    if (titleEl) titleEl.textContent = `Billing History — ${tenant ? tenant.name : 'PG Tenant'}`;
    if (bodyEl) {
      if (bills.length === 0) {
        bodyEl.innerHTML = `<div class="pg-empty-box">No monthly bills generated for ${esc(tenant ? tenant.name : 'this tenant')} yet.</div>`;
      } else {
        bodyEl.innerHTML = `
          <div class="pg-table-wrap">
            <table class="pg-table">
              <thead>
                <tr><th>Month &amp; Bill #</th><th>Plan &amp; Food</th><th>Current Rent</th><th>Prev Due</th><th>Total / Paid</th><th>Remaining</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                ${bills.slice().reverse().map(b => `
                  <tr>
                    <td><strong>${esc(formatBillMonthLabel(b.billingMonth))}</strong><div style="font-size:0.74rem;font-family:monospace;color:#64748B;">${esc(b.billNumber)}</div></td>
                    <td>${esc(b.sharingType)} • ${esc(b.foodPreference)}</td>
                    <td>${formatInr(b.currentRent)}</td>
                    <td>${formatInr(b.previousDue)}</td>
                    <td><strong>${formatInr(b.totalPayable)}</strong> / <span style="color:#15803D;">${formatInr(b.totalPaymentAllocated ?? b.paidAmount)}</span></td>
                    <td style="font-weight:700;color:${b.remainingAmount > 0 ? '#DC2626' : '#15803D'};">${formatInr(b.remainingAmount)}</td>
                    <td>${paymentBadgeHtml(b.paymentStatus)}</td>
                    <td><button type="button" class="pg-btn pg-btn-secondary" style="padding:4px 8px;font-size:0.74rem;" onclick="closeModal('modalPgTenantBillingHistory'); openPgBillDetailsModal('${esc(b.id)}')">Open</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
      }
    }
    if (typeof window.openModal === 'function') window.openModal('modalPgTenantBillingHistory');
  };

  window.handlePgCollectPayMethodChange = function (methodVal) {
    const wrap = document.getElementById('pgCollectPayTxnRefGroup');
    const lbl = document.getElementById('pgCollectPayTxnRefLabel');
    const inp = document.getElementById('pgCollectPayTxnRef');
    if (!wrap) return;
    if (methodVal === 'Cash') {
      wrap.style.display = 'none';
      if (inp) { inp.value = ''; inp.required = false; }
    } else if (methodVal === 'UPI') {
      wrap.style.display = '';
      if (lbl) lbl.innerHTML = 'Transaction ID / UTR <span style="color:#EF4444;">*</span>';
      if (inp) { inp.placeholder = 'Enter mandatory UPI UTR'; inp.required = true; }
    } else if (methodVal === 'Bank Transfer') {
      wrap.style.display = '';
      if (lbl) lbl.textContent = 'Transaction Reference (Optional)';
      if (inp) { inp.placeholder = 'Optional Bank Ref ID'; inp.required = false; }
    } else {
      wrap.style.display = '';
      if (lbl) lbl.textContent = 'Reference (Optional)';
      if (inp) { inp.placeholder = 'Optional Reference'; inp.required = false; }
    }
  };

  window.openPgCollectBillPaymentModal = function (billId) {
    const bill = svc().decorateAllPgBills(svc().state.pgBills || []).find(b => b.id === billId);
    if (!bill) return;
    if (bill.remainingAmount <= 0) {
      toast(`Bill ${bill.billNumber} is already fully paid.`, 'info');
      return;
    }
    document.getElementById('pgCollectPayBillId').value = bill.id;
    document.getElementById('pgCollectPaySummaryBox').innerHTML = `
      <div class="pg-alert-banner pg-alert-info">
        <strong>${esc(bill.tenantName)}</strong> (${esc(bill.billNumber)} • ${esc(formatBillMonthLabel(bill.billingMonth))})<br>
        Total Payable: <strong>${formatInr(bill.totalPayable)}</strong> • Remaining Balance: <strong style="color:#DC2626;">${formatInr(bill.remainingAmount)}</strong>
      </div>
    `;
    const amtInp = document.getElementById('pgCollectPayAmount');
    amtInp.value = bill.remainingAmount;
    amtInp.max = bill.remainingAmount;
    document.getElementById('pgCollectPayMaxHint').textContent = `Maximum payable: ${formatInr(bill.remainingAmount)}`;
    document.getElementById('pgCollectPayDate').value = todayIsoDate();
    document.getElementById('pgCollectPayMethod').value = 'UPI';
    document.getElementById('pgCollectPayTxnRef').value = '';
    document.getElementById('pgCollectPayNotes').value = '';
    const errBox = document.getElementById('pgCollectPayErrorBox');
    if (errBox) { errBox.style.display = 'none'; errBox.textContent = ''; }
    window.handlePgCollectPayMethodChange('UPI');
    if (typeof window.openModal === 'function') window.openModal('modalPgCollectBillPayment');
  };

  window.handlePgCollectBillPaymentSubmit = async function (e) {
    e.preventDefault();
    if (_isRecordingPgBillPayment) return;

    const billId = document.getElementById('pgCollectPayBillId').value;
    const amount = Number(document.getElementById('pgCollectPayAmount').value) || 0;
    const paymentDate = document.getElementById('pgCollectPayDate').value;
    const paymentMethod = document.getElementById('pgCollectPayMethod').value;
    const transactionReference = document.getElementById('pgCollectPayTxnRef').value;
    const notes = document.getElementById('pgCollectPayNotes').value;
    const errBox = document.getElementById('pgCollectPayErrorBox');
    const btn = document.getElementById('pgCollectPaySubmitBtn');
    if (errBox) errBox.style.display = 'none';

    try {
      svc().validatePaymentMethodAndRef(paymentMethod, transactionReference, amount, 'Monthly Rent Payment');
    } catch (valErr) {
      if (errBox) { errBox.textContent = valErr.message; errBox.style.display = 'block'; }
      toast(valErr.message, 'error');
      return;
    }

    if (!confirm(`Confirm recording ${formatInr(amount)} via ${paymentMethod}?`)) {
      return;
    }

    _isRecordingPgBillPayment = true;
    if (btn) { btn.disabled = true; btn.textContent = 'Recording...'; }

    try {
      const idempotencyKey = `pgbpay_${billId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const res = await svc().recordPgBillPayment({
        pgBillId: billId,
        amount,
        paymentDate,
        paymentMethod,
        transactionReference,
        notes,
        idempotencyKey
      });
      if (typeof window.closeModal === 'function') window.closeModal('modalPgCollectBillPayment');
      toast(`Recorded ${formatInr(res.payment.amount)} (${res.payment.receiptNumber})!`, 'success');
      renderPgBillingPanel();
    } catch (err) {
      if (errBox) { errBox.textContent = err.message; errBox.style.display = 'block'; }
      toast(err.message || 'Failed to record payment', 'error');
    } finally {
      _isRecordingPgBillPayment = false;
      if (btn) { btn.disabled = false; btn.textContent = 'Confirm & Record Payment'; }
    }
  };

  window.previewPgBillPdf = function (billId) {
    const bill = svc().decorateAllPgBills(svc().state.pgBills || []).find(b => b.id === billId);
    if (!bill || !window.RentoraPGBillingPDF) return;
    const pg = (svc().state.pgProperties || []).find(p => p.id === bill.pgId);
    const payments = svc().getPgBillPayments(bill.id);
    const html = window.RentoraPGBillingPDF.buildPgMonthlyBillPdfHtml(bill, pg, svc().state.pgSettings, payments);

    document.getElementById('modalPgPdfPreviewTitle').textContent = `PG Monthly Bill — ${bill.billNumber}`;
    document.getElementById('modalPgPdfPreviewBody').innerHTML = html;
    document.getElementById('modalPgPdfPreviewFooter').innerHTML = `
      <button type="button" class="btn btn-secondary btn-sm" onclick="closeModal('modalPgPdfPreview')">Close</button>
      <button type="button" class="btn btn-primary btn-sm" onclick="RentoraPGBillingPDF.downloadPgBillPdf('${esc(bill.id)}')">Download Bill PDF</button>
    `;
    if (typeof window.openModal === 'function') window.openModal('modalPgPdfPreview');
  };

  window.previewPgReceiptPdf = function (paymentId) {
    const payment = (svc().state.pgPayments || []).find(p => p.id === paymentId);
    if (!payment || !window.RentoraPGBillingPDF) return;
    const bill = svc().decorateAllPgBills(svc().state.pgBills || []).find(b => b.id === payment.pgBillId);
    const pg = (svc().state.pgProperties || []).find(p => p.id === payment.pgId);
    const html = window.RentoraPGBillingPDF.buildPgPaymentReceiptPdfHtml(payment, bill, pg, svc().state.pgSettings);

    document.getElementById('modalPgPdfPreviewTitle').textContent = `Payment Receipt — ${payment.receiptNumber || payment.id}`;
    document.getElementById('modalPgPdfPreviewBody').innerHTML = html;
    document.getElementById('modalPgPdfPreviewFooter').innerHTML = `
      <button type="button" class="btn btn-secondary btn-sm" onclick="closeModal('modalPgPdfPreview')">Close</button>
      <button type="button" class="btn btn-primary btn-sm" onclick="RentoraPGBillingPDF.downloadPgReceiptPdf('${esc(payment.id)}')">Download Receipt PDF</button>
    `;
    if (typeof window.openModal === 'function') window.openModal('modalPgPdfPreview');
  };

  // =========================================================================
  // PHASE 5: DASHBOARD BUSINESS INSIGHTS & REPORTS WORKSPACE
  // =========================================================================
  const _pgReportUiState = {
    pgId: 'all',
    periodMode: 'all',
    month: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`,
    year: String(new Date().getFullYear()),
    startDate: `${new Date().getFullYear()}-01-01`,
    endDate: new Date().toISOString().slice(0, 10),
    activeTab: 'financials',
    exportType: 'monthly_financial',
    foodPreference: 'all',
    sharingType: 'all',
    tenantStatus: 'all',
    paymentStatus: 'all',
    search: '',
    tenantLimit: 25,
    loading: false,
    error: ''
  };

  function getReportsEngine() {
    return window.RentoraPGReports;
  }

  function getExportEngine() {
    return window.RentoraPGExport;
  }

  function renderMonthlyCollectionSvgChart(months) {
    if (!months || months.length === 0) {
      return `<div class="pg-empty-box" style="padding:20px;">No monthly bills or payments recorded yet for trend analysis.</div>`;
    }
    const items = months.slice(-6);
    const maxVal = Math.max(1000, ...items.map(m => Math.max(m.billedAmount, m.collectedAmount)));
    return `
      <div class="pg-chart-bars" role="img" aria-label="Monthly Rent Billed vs Collected Chart">
        ${items.map(m => {
          const bH = Math.max(6, Math.round((m.billedAmount / maxVal) * 100));
          const cH = Math.max(m.collectedAmount > 0 ? 6 : 2, Math.round((m.collectedAmount / maxVal) * 100));
          return `
            <div class="pg-chart-col" title="${esc(m.label)}: Billed ${formatInr(m.billedAmount)} | Collected ${formatInr(m.collectedAmount)}">
              <div class="pg-chart-pair">
                <div class="pg-bar-track"><div class="pg-bar-fill pg-bar-billed" style="height:${bH}%;"></div></div>
                <div class="pg-bar-track"><div class="pg-bar-fill pg-bar-collected" style="height:${cH}%;"></div></div>
              </div>
              <div class="pg-chart-amt">${svc().formatCompactINR(m.collectedAmount)}</div>
              <div class="pg-chart-lbl">${esc(m.label)}</div>
            </div>
          `;
        }).join('')}
      </div>
      <div class="pg-chart-legend">
        <span><i class="pg-dot-billed"></i> Rent Billed</span>
        <span><i class="pg-dot-collected"></i> Rent Collected</span>
      </div>
    `;
  }

  function renderOccupancyTrendChart(trend) {
    if (!trend || trend.length === 0) {
      return `<div class="pg-empty-box" style="padding:20px;">Add rooms and beds to track occupancy trends.</div>`;
    }
    return `
      <div class="pg-chart-bars pg-chart-bars--occ" role="img" aria-label="Occupancy Trend Chart">
        ${trend.map(t => `
          <div class="pg-chart-col" title="${esc(t.label)}: ${t.occupiedCount}/${t.totalBeds} Beds (${t.occupancyPercent}%)">
            <div class="pg-chart-pair pg-chart-pair--single">
              <div class="pg-bar-track"><div class="pg-bar-fill pg-bar-occ" style="height:${Math.max(4, t.occupancyPercent)}%;"></div></div>
            </div>
            <div class="pg-chart-amt">${t.occupancyPercent}%</div>
            <div class="pg-chart-lbl">${esc(t.label)}</div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function formatPgSubmissionTimestamp(isoStr) {
    if (!isoStr) return '—';
    try {
      const d = new Date(isoStr);
      if (isNaN(d.getTime())) return String(isoStr);
      return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (_) {
      return String(isoStr);
    }
  }

  function renderPgPendingPaymentsSectionMarkup(pgIdFilter = 'all', isOverview = false) {
    if (typeof svc().getPendingPgPayments !== 'function') return '';
    const pending = svc().getPendingPgPayments(pgIdFilter);
    if (isOverview && pending.length === 0) return '';

    return `
      <div class="pg-card" id="${isOverview ? 'pgOverviewPendingPaymentsCard' : 'pgBillingPendingPaymentsCard'}" style="margin-bottom:18px;border:1.5px solid ${pending.length > 0 ? '#FCD34D' : '#E2E8F0'};">
        <div class="pg-card-header" style="margin-bottom:12px;">
          <div>
            <div class="pg-card-title" style="display:flex;align-items:center;gap:8px;">
              Pending Payment Verifications
              <span class="pg-status-badge ${pending.length > 0 ? 'pg-status-partial' : 'pg-status-paid'}">${pending.length} Pending</span>
            </div>
            <div class="pg-card-subtitle">Payments submitted by PG tenants from the Rentora Tenant App awaiting owner approval.</div>
          </div>
          ${isOverview ? `<button type="button" class="pg-link-btn" onclick="navigatePgRoute('billing')">Open Billing &amp; Payments →</button>` : ''}
        </div>
        ${pending.length === 0 ? `
          <div class="pg-empty-box">No pending tenant payment submissions right now.</div>
        ` : `
          <div class="pg-table-wrap">
            <table class="pg-table">
              <thead>
                <tr>
                  <th>Tenant &amp; PG</th>
                  <th>Room / Bed</th>
                  <th>Related Bill</th>
                  <th>Method &amp; UTR / Ref</th>
                  <th>Submitted</th>
                  <th style="text-align:right;">Amount</th>
                  <th>Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${pending.map(p => `
                  <tr>
                    <td>
                      <strong>${esc(p.tenantName)}</strong>
                      <div style="font-size:0.75rem;color:#64748B;">${esc(p.pgName)}</div>
                    </td>
                    <td>Room ${esc(p.roomNumber)} • Bed ${esc(p.bedNumber)}</td>
                    <td>
                      <div style="font-family:monospace;font-size:0.8rem;font-weight:700;">${esc(p.billNumber)}</div>
                      <div style="font-size:0.74rem;color:#64748B;">${p.billingMonth ? esc(formatBillMonthLabel(p.billingMonth)) : 'Monthly Bill'}</div>
                    </td>
                    <td>
                      <span class="pg-status-badge pg-badge-indigo">${esc(p.paymentMethodLabel)}</span>
                      <div style="font-family:monospace;font-size:0.76rem;color:#334155;margin-top:3px;">${esc(p.transactionReference || '—')}</div>
                    </td>
                    <td style="font-size:0.78rem;color:#475569;">${esc(formatPgSubmissionTimestamp(p.submittedAt))}</td>
                    <td style="text-align:right;font-weight:800;color:#0F172A;">${formatInr(p.amount)}</td>
                    <td><span class="pg-status-badge pg-status-partial">Pending Verification</span></td>
                    <td style="text-align:right;white-space:nowrap;">
                      <button type="button" class="pg-btn pg-btn-primary" style="padding:5px 10px;font-size:0.76rem;" onclick="openPgApprovePaymentConfirmModal('${esc(p.id)}')">Approve</button>
                      <button type="button" class="pg-btn pg-btn-danger" style="padding:5px 10px;font-size:0.76rem;margin-left:4px;" onclick="openPgRejectPaymentModal('${esc(p.id)}')">Reject</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  }

  function renderPgDashboardPendingPayments() {
    const insightsEl = document.getElementById('pgDashboardBusinessInsights');
    if (!insightsEl || !insightsEl.parentNode) return;
    let host = document.getElementById('pgDashboardPendingPayments');
    if (!host) {
      host = document.createElement('div');
      host.id = 'pgDashboardPendingPayments';
      insightsEl.parentNode.insertBefore(host, insightsEl);
    }
    const activePg = svc().state.activePgProperty;
    host.innerHTML = renderPgPendingPaymentsSectionMarkup(activePg ? activePg.id : 'all', true);
  }

  window.openPgApprovePaymentConfirmModal = function (paymentId) {
    const p = (svc().getPendingPgPayments('all') || []).find(item => item.id === paymentId);
    if (!p) { toast('Pending payment not found.', 'error'); return; }

    openPgDynamicModal(
      'modalPgApprovePendingPayment',
      `Approve Tenant Payment — ${esc(p.tenantName)}`,
      `
        <div class="pg-alert-banner pg-alert-info" style="margin-bottom:12px;">
          Confirm that you have received <strong>${formatInr(p.amount)}</strong> via <strong>${esc(p.paymentMethodLabel)}</strong>${p.transactionReference ? ` (UTR/Ref: <code>${esc(p.transactionReference)}</code>)` : ''}.
        </div>
        <div class="pg-profile-kv-grid">
          <div class="pg-profile-kv"><span>Tenant</span><strong>${esc(p.tenantName)}</strong></div>
          <div class="pg-profile-kv"><span>PG &amp; Bed</span><strong>${esc(p.pgName)} • Rm ${esc(p.roomNumber)} • Bed ${esc(p.bedNumber)}</strong></div>
          <div class="pg-profile-kv"><span>Related Bill</span><strong>${esc(p.billNumber)} (${p.billingMonth ? esc(formatBillMonthLabel(p.billingMonth)) : '—'})</strong></div>
          <div class="pg-profile-kv"><span>Submitted At</span><strong>${esc(formatPgSubmissionTimestamp(p.submittedAt))}</strong></div>
        </div>
      `,
      `
        <button type="button" class="pg-btn pg-btn-secondary" onclick="closePgDynamicModal('modalPgApprovePendingPayment')">Cancel</button>
        <button type="button" id="pgBtnConfirmApprovePayment" class="pg-btn pg-btn-primary" onclick="confirmPgApprovePendingPayment('${esc(paymentId)}')">Confirm Approve</button>
      `
    );
  };

  window.confirmPgApprovePendingPayment = async function (paymentId) {
    const btn = document.getElementById('pgBtnConfirmApprovePayment');
    if (btn) { btn.disabled = true; btn.textContent = 'Approving...'; }
    try {
      const res = await svc().approvePendingPgPayment(paymentId);
      closePgDynamicModal('modalPgApprovePendingPayment');
      toast(`Payment approved (${res && res.payment ? res.payment.receiptNumber : 'Receipt generated'}). Bill updated.`, 'success');
    } catch (err) {
      toast(err.message || 'Failed to approve payment', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Confirm Approve'; }
    }
  };

  window.openPgRejectPaymentModal = function (paymentId) {
    const p = (svc().getPendingPgPayments('all') || []).find(item => item.id === paymentId);
    if (!p) { toast('Pending payment not found.', 'error'); return; }

    openPgDynamicModal(
      'modalPgRejectPendingPayment',
      `Reject Tenant Payment — ${esc(p.tenantName)}`,
      `
        <div class="pg-alert-banner pg-alert-warn" style="margin-bottom:12px;">
          Rejecting <strong>${formatInr(p.amount)}</strong>${p.transactionReference ? ` (UTR/Ref: <code>${esc(p.transactionReference)}</code>)` : ''} will NOT update the bill balance. The rejection reason will be visible to the tenant.
        </div>
        <div class="form-group">
          <label for="pgRejectPaymentReason">Rejection Reason <span style="color:#DC2626;">*</span></label>
          <textarea id="pgRejectPaymentReason" class="form-control" rows="3" placeholder="e.g., UTR not found in bank statement, incorrect amount..."></textarea>
        </div>
      `,
      `
        <button type="button" class="pg-btn pg-btn-secondary" onclick="closePgDynamicModal('modalPgRejectPendingPayment')">Cancel</button>
        <button type="button" id="pgBtnConfirmRejectPayment" class="pg-btn pg-btn-danger" onclick="confirmPgRejectPendingPayment('${esc(paymentId)}')">Confirm Reject</button>
      `
    );
  };

  window.confirmPgRejectPendingPayment = async function (paymentId) {
    const reasonEl = document.getElementById('pgRejectPaymentReason');
    const reason = reasonEl ? reasonEl.value.trim() : '';
    if (!reason) {
      toast('Please enter a rejection reason.', 'error');
      return;
    }
    const btn = document.getElementById('pgBtnConfirmRejectPayment');
    if (btn) { btn.disabled = true; btn.textContent = 'Rejecting...'; }
    try {
      await svc().rejectPendingPgPayment(paymentId, reason);
      closePgDynamicModal('modalPgRejectPendingPayment');
      toast('Payment submission rejected.', 'success');
    } catch (err) {
      toast(err.message || 'Failed to reject payment', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Confirm Reject'; }
    }
  };

  function renderPgDashboardBusinessInsights() {
    const container = document.getElementById('pgDashboardBusinessInsights');
    if (!container || !getReportsEngine()) return;
    const activePg = svc().state.activePgProperty;
    if (!activePg) {
      container.innerHTML = '';
      return;
    }

    const ins = getReportsEngine().computeDashboardInsights(activePg.id);
    const fi = ins.foodInsights;
    const shareMax = Math.max(1, ...ins.sharingDistribution.map(s => Math.max(s.totalBeds, s.tenantCount)));

    container.innerHTML = `
      <div class="pg-insights-section">
        <div class="pg-card-header" style="margin-bottom:12px;">
          <div class="pg-card-title">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
            Business Insights — ${esc(activePg.name)}
          </div>
          <button type="button" class="pg-link-btn" onclick="navigatePgRoute('reports')">Open Full Reports →</button>
        </div>

        <div class="pg-insights-grid">
          <div class="pg-card">
            <div class="pg-card-header">
              <div class="pg-card-title" style="font-size:0.95rem;">Monthly Collection &amp; Occupancy Trend</div>
              <span class="pg-status-badge pg-status-paid">${ins.summary.occupancyPercent}% Occ</span>
            </div>
            <div class="pg-insights-dual-charts">
              <div>
                <div class="pg-insight-subhead">Rent Billed vs Collected</div>
                ${renderMonthlyCollectionSvgChart(ins.monthlyCollectionTrend)}
              </div>
              <div>
                <div class="pg-insight-subhead">Occupancy Progression</div>
                ${renderOccupancyTrendChart(ins.occupancyTrend)}
              </div>
            </div>
          </div>

          <div class="pg-card">
            <div class="pg-card-header">
              <div class="pg-card-title" style="font-size:0.95rem;">Food &amp; Sharing Distribution</div>
              <span class="pg-status-badge pg-badge-indigo">${fi.totalActiveTenants} Active</span>
            </div>
            <div class="pg-dist-block">
              <div class="pg-dist-head">
                <span>With Food: <strong>${fi.withFoodCount}</strong> (${fi.withFoodPercent}%)</span>
                <span>Without Food: <strong>${fi.withoutFoodCount}</strong> (${fi.withoutFoodPercent}%)</span>
              </div>
              <div class="pg-dual-meter">
                <div class="pg-dual-meter-a" style="width:${fi.withFoodPercent}%;"></div>
                <div class="pg-dual-meter-b" style="width:${fi.withoutFoodPercent}%;"></div>
              </div>
            </div>
            <div class="pg-sharing-bars-list">
              ${ins.sharingDistribution.length === 0
                ? `<div style="font-size:0.82rem;color:#64748B;">No sharing configurations yet.</div>`
                : ins.sharingDistribution.slice(0, 5).map(s => `
                  <div class="pg-share-meter-row">
                    <div class="pg-share-meter-top">
                      <span>${esc(s.sharingType)}</span>
                      <span>${s.occupiedBeds}/${s.totalBeds} beds (${s.occupancyPercent}%)</span>
                    </div>
                    <div class="pg-meter-track">
                      <div class="pg-meter-fill" style="width:${Math.min(100, Math.max(0, Number(s.occupancyPercent) || 0))}%;"></div>
                    </div>
                  </div>
                `).join('')}
            </div>
          </div>
        </div>

        <div class="pg-card" style="margin-top:14px;">
          <div class="pg-card-header">
            <div class="pg-card-title" style="font-size:0.95rem;">Outstanding Rent Summary &amp; Top Pending Tenants</div>
            <span class="pg-status-badge ${ins.summary.totalOutstanding > 0 ? 'pg-status-unpaid' : 'pg-status-paid'}">Total Due: ${formatInr(ins.summary.totalOutstanding)}</span>
          </div>
          ${ins.topOutstandingTenants.length === 0
            ? `<div style="font-size:0.86rem;color:#15803D;font-weight:600;padding:8px 0;">All generated monthly rent bills for ${esc(activePg.name)} are settled.</div>`
            : `<div class="pg-top-due-list">
                ${ins.topOutstandingTenants.map(r => `
                  <div class="pg-top-due-row">
                    <div>
                      <strong>${esc(r.tenantName)}</strong>
                      <span class="pg-top-due-meta">Room ${esc(r.roomNumber)} • ${esc(r.bedNumber)} • Oldest Due: ${esc(r.oldestPendingMonth)}</span>
                    </div>
                    <div style="display:flex;align-items:center;gap:10px;">
                      <strong style="color:#DC2626;">${formatInr(r.outstandingAmount)}</strong>
                      <button type="button" class="pg-btn pg-btn-secondary" style="padding:4px 9px;font-size:0.74rem;" onclick="navigatePgRoute('billing')">Collect</button>
                    </div>
                  </div>
                `).join('')}
              </div>`}
        </div>
      </div>
    `;
  }

  window.updatePgReportFilter = function (key, value) {
    _pgReportUiState[key] = value;
    _pgReportUiState.error = '';
    if (key === 'periodMode' || key === 'pgId' || key === 'activeTab') {
      _pgReportUiState.tenantLimit = 25;
    }
    renderPgReportsPanel();
  };

  window.switchPgReportTab = function (tabKey) {
    _pgReportUiState.activeTab = tabKey;
    renderPgReportsPanel();
  };

  window.showMorePgReportTenants = function () {
    _pgReportUiState.tenantLimit += 50;
    renderPgReportsPanel();
  };

  window.refreshPgReportsData = function () {
    _pgReportUiState.loading = true;
    _pgReportUiState.error = '';
    renderPgReportsPanel();
    setTimeout(() => {
      _pgReportUiState.loading = false;
      renderPgReportsPanel();
      toast('PG Analytics & Reports refreshed.', 'success');
    }, 150);
  };

  function buildCurrentReportSnapshot() {
    const eng = getReportsEngine();
    if (!eng) throw new Error('PG Reports Engine is unavailable.');
    return eng.computePgReportsSnapshot(_pgReportUiState);
  }

  window.exportPgReportExcel = function (reportType) {
    try {
      const exp = getExportEngine();
      if (!exp) throw new Error('PG Export utility is unavailable.');
      const targetType = reportType || _pgReportUiState.exportType || 'monthly_financial';
      const snap = buildCurrentReportSnapshot();
      exp.downloadPgExcelReport(targetType, snap, svc().state.pgSettings);
    } catch (err) {
      toast(err.message || 'Excel export failed.', 'error');
    }
  };

  window.previewPgReportPdf = function (reportType) {
    try {
      const exp = getExportEngine();
      if (!exp) throw new Error('PG Export utility is unavailable.');
      const targetType = reportType || _pgReportUiState.exportType || 'monthly_financial';
      const snap = buildCurrentReportSnapshot();
      const html = exp.buildPgReportPdfHtml(targetType, snap, svc().state.pgSettings);
      const titleEl = document.getElementById('modalPgPdfPreviewTitle');
      const bodyEl = document.getElementById('modalPgPdfPreviewBody');
      const footerEl = document.getElementById('modalPgPdfPreviewFooter');
      if (titleEl) titleEl.textContent = exp.REPORT_TITLES[targetType] || 'PG Report PDF';
      if (bodyEl) bodyEl.innerHTML = html;
      if (footerEl) {
        footerEl.innerHTML = `
          <button type="button" class="btn btn-secondary btn-sm" onclick="closeModal('modalPgPdfPreview')">Close</button>
          <button type="button" class="btn btn-primary btn-sm" onclick="downloadCurrentPgReportPdf('${esc(targetType)}')">Download PDF</button>
        `;
      }
      if (typeof window.openModal === 'function') window.openModal('modalPgPdfPreview');
    } catch (err) {
      toast(err.message || 'Unable to preview PDF.', 'error');
    }
  };

  window.downloadCurrentPgReportPdf = async function (reportType) {
    try {
      const exp = getExportEngine();
      if (!exp) throw new Error('PG Export utility is unavailable.');
      const targetType = reportType || _pgReportUiState.exportType || 'monthly_financial';
      const snap = buildCurrentReportSnapshot();
      await exp.downloadPgReportPdf(targetType, snap, svc().state.pgSettings);
    } catch (err) {
      toast(err.message || 'PDF download failed.', 'error');
    }
  };

  function renderPgReportsPanel() {
    const workspace = document.getElementById('pgReportsWorkspace');
    if (!workspace) return;

    const eng = getReportsEngine();
    const exp = getExportEngine();
    if (!eng || !exp) {
      workspace.innerHTML = `<div class="pg-card" style="padding:28px;text-align:center;color:#64748B;">PG Analytics &amp; Export modules are loading or unavailable.</div>`;
      return;
    }

    const pgProps = svc().state.pgProperties || [];
    if (svc().state.loading || _pgReportUiState.loading) {
      workspace.innerHTML = `<div class="pg-card" style="padding:36px;text-align:center;color:#64748B;">Loading PG Financial &amp; Occupancy Analytics...</div>`;
      return;
    }

    if (pgProps.length === 0) {
      workspace.innerHTML = `
        <div class="pg-empty-box">
          Add your first PG property to view financial analytics, occupancy trends, and Excel/PDF exports.
          <div style="margin-top:12px;">
            <button type="button" class="pg-btn pg-btn-primary" onclick="navigatePgRoute('add-property')">+ Add PG Property</button>
          </div>
        </div>
      `;
      return;
    }

    let snap;
    try {
      snap = buildCurrentReportSnapshot();
    } catch (err) {
      _pgReportUiState.error = err.message || 'Invalid report filter settings.';
      snap = getReportsEngine().computePgReportsSnapshot({ ..._pgReportUiState, periodMode: 'all', startDate: '', endDate: '' });
    }

    const s = snap.summary;
    const mc = snap.monthlyCollection;
    const outRep = snap.outstandingReport;
    const advRep = snap.advanceRentReport;
    const depRep = snap.securityDepositReport;
    const occ = snap.occupancyAnalytics;
    const ta = snap.tenantAnalytics;
    const fi = snap.foodAndSharingInsights;

    const uniqueSharingOpts = Array.from(new Set(ta.allRows.map(r => r.sharingType).filter(Boolean))).sort();
    const visibleTenants = ta.rows.slice(0, _pgReportUiState.tenantLimit);
    const hasMoreTenants = ta.rows.length > visibleTenants.length;

    let tabBodyHtml = '';
    if (_pgReportUiState.activeTab === 'financials') {
      tabBodyHtml = `
        <div class="pg-card" style="margin-bottom:16px;">
          <div class="pg-card-header">
            <div class="pg-card-title">A. Monthly Rent Collection &amp; Trend</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <span class="pg-status-badge pg-status-paid">${mc.totals.paidCount} Paid</span>
              <span class="pg-status-badge pg-status-partial">${mc.totals.partialCount} Partial</span>
              <span class="pg-status-badge pg-status-unpaid">${mc.totals.unpaidCount} Unpaid</span>
            </div>
          </div>
          ${renderMonthlyCollectionSvgChart(mc.months)}
          <div class="pg-table-wrap" style="margin-top:14px;">
            <table class="pg-table">
              <thead>
                <tr><th>Billing Month</th><th>Bills</th><th>Rent Billed</th><th>Rent Collected</th><th>Outstanding</th><th>Paid / Partial / Unpaid</th></tr>
              </thead>
              <tbody>
                ${mc.months.length === 0
                  ? `<tr><td colspan="6" style="text-align:center;color:#64748B;padding:24px;">No monthly bills or rent payments found for the selected filter.</td></tr>`
                  : mc.months.map(m => `
                    <tr>
                      <td><strong>${esc(m.label)}</strong> <span style="font-size:0.75rem;color:#64748B;">(${esc(m.billingMonth)})</span></td>
                      <td>${m.billCount}</td>
                      <td style="font-weight:700;">${formatInr(m.billedAmount)}</td>
                      <td style="font-weight:700;color:#15803D;">${formatInr(m.collectedAmount)}</td>
                      <td style="font-weight:700;color:${m.outstandingAmount > 0 ? '#DC2626' : '#15803D'};">${formatInr(m.outstandingAmount)}</td>
                      <td>${m.paidCount} / ${m.partialCount} / ${m.unpaidCount}</td>
                    </tr>
                  `).join('')}
              </tbody>
              ${mc.months.length > 0 ? `
                <tfoot>
                  <tr style="background:#EEF2FF;font-weight:800;">
                    <td>TOTAL</td>
                    <td>${mc.totals.billCount}</td>
                    <td>${formatInr(mc.totals.billedAmount)}</td>
                    <td style="color:#15803D;">${formatInr(mc.totals.collectedAmount)}</td>
                    <td style="color:${mc.totals.outstandingAmount > 0 ? '#DC2626' : '#15803D'};">${formatInr(mc.totals.outstandingAmount)}</td>
                    <td>${mc.totals.paidCount} / ${mc.totals.partialCount} / ${mc.totals.unpaidCount}</td>
                  </tr>
                </tfoot>` : ''}
            </table>
          </div>
        </div>

        <div class="pg-card">
          <div class="pg-card-header">
            <div class="pg-card-title">B. Outstanding Rent Report (${outRep.tenantsCount} Tenant(s))</div>
            <div style="display:flex;gap:8px;align-items:center;">
              <strong style="color:#DC2626;">Total Outstanding: ${formatInr(outRep.totalOutstanding)}</strong>
              <button type="button" class="pg-btn pg-btn-secondary" style="padding:5px 10px;font-size:0.76rem;" onclick="exportPgReportExcel('outstanding')">Excel</button>
              <button type="button" class="pg-btn pg-btn-secondary" style="padding:5px 10px;font-size:0.76rem;" onclick="previewPgReportPdf('outstanding')">PDF</button>
            </div>
          </div>
          <div class="pg-table-wrap">
            <table class="pg-table">
              <thead>
                <tr><th>Tenant</th><th>PG • Room • Bed</th><th>Oldest Pending Month</th><th>Last Payment Date</th><th>Status</th><th style="text-align:right;">Outstanding Amount</th></tr>
              </thead>
              <tbody>
                ${outRep.rows.length === 0
                  ? `<tr><td colspan="6" style="text-align:center;color:#15803D;padding:24px;">No outstanding monthly rent dues under the active filters.</td></tr>`
                  : outRep.rows.map(r => `
                    <tr>
                      <td><strong>${esc(r.tenantName)}</strong><div style="font-size:0.74rem;color:#64748B;">${esc(r.contact)}</div></td>
                      <td>${esc(r.pgName)} <div style="font-size:0.74rem;color:#4F46E5;font-weight:700;">Room ${esc(r.roomNumber)} • ${esc(r.bedNumber)}</div></td>
                      <td>${esc(r.oldestPendingMonth)}</td>
                      <td>${esc(r.lastPaymentDate)}</td>
                      <td>${paymentBadgeHtml(r.paymentStatus)}</td>
                      <td style="text-align:right;font-weight:800;color:#DC2626;">${formatInr(r.outstandingAmount)}</td>
                    </tr>
                  `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (_pgReportUiState.activeTab === 'advance_deposits') {
      tabBodyHtml = `
        <div class="pg-card" style="margin-bottom:16px;">
          <div class="pg-card-header">
            <div class="pg-card-title">C. Advance Rent Report (Separate Category)</div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <span class="pg-status-badge pg-badge-indigo">Total Held: ${formatInr(advRep.totalAdvanceHeld)}</span>
              <button type="button" class="pg-btn pg-btn-secondary" style="padding:5px 10px;font-size:0.76rem;" onclick="exportPgReportExcel('advance_rent')">Excel</button>
              <button type="button" class="pg-btn pg-btn-secondary" style="padding:5px 10px;font-size:0.76rem;" onclick="previewPgReportPdf('advance_rent')">PDF</button>
            </div>
          </div>
          <div class="pg-table-wrap">
            <table class="pg-table">
              <thead>
                <tr><th>Tenant</th><th>PG • Room • Bed</th><th>Payment Date</th><th>Method &amp; Ref</th><th>Utilization</th><th>Status</th><th style="text-align:right;">Advance Received</th></tr>
              </thead>
              <tbody>
                ${advRep.rows.length === 0
                  ? `<tr><td colspan="7" style="text-align:center;color:#64748B;padding:24px;">No advance rent records found for this PG/date filter.</td></tr>`
                  : advRep.rows.map(r => `
                    <tr>
                      <td><strong>${esc(r.tenantName)}</strong></td>
                      <td>${esc(r.pgName)} • Rm ${esc(r.roomNumber)} (${esc(r.bedNumber)})</td>
                      <td>${esc(r.lastPaymentDate)}</td>
                      <td style="font-size:0.78rem;">${esc(r.paymentMethod)} ${r.transactionReference !== '—' ? `• <code>${esc(r.transactionReference)}</code>` : ''}</td>
                      <td style="font-size:0.78rem;color:#64748B;">${r.utilizationSupported ? formatInr(r.advanceUtilized) : 'Not recorded'}</td>
                      <td>${paymentBadgeHtml(r.advanceStatus)}</td>
                      <td style="text-align:right;font-weight:800;color:#4338CA;">${formatInr(r.advancePaid)}</td>
                    </tr>
                  `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="pg-card">
          <div class="pg-card-header">
            <div class="pg-card-title">D. Security Deposit Report (Escrow — Not Rental Income)</div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <span class="pg-status-badge pg-badge-purple">Held Balance: ${formatInr(depRep.totalDepositsHeld)}</span>
              <button type="button" class="pg-btn pg-btn-secondary" style="padding:5px 10px;font-size:0.76rem;" onclick="exportPgReportExcel('security_deposit')">Excel</button>
              <button type="button" class="pg-btn pg-btn-secondary" style="padding:5px 10px;font-size:0.76rem;" onclick="previewPgReportPdf('security_deposit')">PDF</button>
            </div>
          </div>
          <div class="pg-table-wrap">
            <table class="pg-table">
              <thead>
                <tr><th>Tenant</th><th>PG • Room • Bed</th><th>Refundable</th><th>Received</th><th>Refunded</th><th>Remaining Held</th><th>Status</th></tr>
              </thead>
              <tbody>
                ${depRep.rows.length === 0
                  ? `<tr><td colspan="7" style="text-align:center;color:#64748B;padding:24px;">No security deposit records matched the active filter.</td></tr>`
                  : depRep.rows.map(r => `
                    <tr>
                      <td><strong>${esc(r.tenantName)}</strong></td>
                      <td>${esc(r.pgName)} • Rm ${esc(r.roomNumber)} (${esc(r.bedNumber)})</td>
                      <td>${r.refundable ? 'Refundable' : 'Non-Refundable'}</td>
                      <td style="font-weight:700;">${formatInr(r.amountReceived)}</td>
                      <td style="color:#64748B;">${formatInr(r.amountRefunded)}</td>
                      <td style="font-weight:800;color:#7C3AED;">${formatInr(r.remainingDepositBalance)}</td>
                      <td>${paymentBadgeHtml(r.status)}</td>
                    </tr>
                  `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (_pgReportUiState.activeTab === 'occupancy_pg') {
      tabBodyHtml = `
        <div class="pg-card" style="margin-bottom:16px;">
          <div class="pg-card-header">
            <div class="pg-card-title">PG-Wise Occupancy &amp; Revenue Comparison</div>
            <div style="display:flex;gap:8px;">
              <button type="button" class="pg-btn pg-btn-secondary" style="padding:5px 10px;font-size:0.76rem;" onclick="exportPgReportExcel('pg_wise')">Excel</button>
              <button type="button" class="pg-btn pg-btn-secondary" style="padding:5px 10px;font-size:0.76rem;" onclick="previewPgReportPdf('pg_wise')">PDF</button>
            </div>
          </div>
          <div class="pg-table-wrap">
            <table class="pg-table">
              <thead>
                <tr><th>PG Property</th><th>Rooms</th><th>Beds (Occ/Vac/Tot)</th><th>Occupancy</th><th>Rent Billed</th><th>Rent Collected</th><th>Outstanding</th><th>Deposits Held</th></tr>
              </thead>
              <tbody>
                ${occ.pgWise.map(p => `
                  <tr>
                    <td><strong>${esc(p.pgName)}</strong><div style="font-size:0.74rem;color:#64748B;">${esc(p.pgType)} • ${esc(p.foodAvailability)}</div></td>
                    <td>${p.totalRooms}</td>
                    <td><strong>${p.occupiedBeds}</strong> / ${p.vacantBeds} / ${p.totalBeds}</td>
                    <td><span class="pg-status-badge pg-status-paid">${p.occupancyPercent}%</span></td>
                    <td>${formatInr(p.monthlyRentBilled)}</td>
                    <td style="color:#15803D;font-weight:700;">${formatInr(p.monthlyRentCollected)}</td>
                    <td style="color:${p.outstandingAmount > 0 ? '#DC2626' : '#15803D'};font-weight:700;">${formatInr(p.outstandingAmount)}</td>
                    <td style="color:#7C3AED;">${formatInr(p.securityDepositsHeld)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="pg-card" style="margin-bottom:16px;">
          <div class="pg-card-header">
            <div class="pg-card-title">Sharing-Type Occupancy Breakdown</div>
            <div style="display:flex;gap:8px;">
              <button type="button" class="pg-btn pg-btn-secondary" style="padding:5px 10px;font-size:0.76rem;" onclick="exportPgReportExcel('occupancy')">Excel</button>
              <button type="button" class="pg-btn pg-btn-secondary" style="padding:5px 10px;font-size:0.76rem;" onclick="previewPgReportPdf('occupancy')">PDF</button>
            </div>
          </div>
          <div class="pg-table-wrap">
            <table class="pg-table">
              <thead>
                <tr><th>Sharing Type</th><th>Rooms</th><th>Total Beds</th><th>Occupied</th><th>Vacant</th><th>Occupancy %</th></tr>
              </thead>
              <tbody>
                ${occ.sharingWise.map(x => `
                  <tr>
                    <td><strong>${esc(x.sharingType)}</strong></td>
                    <td>${x.roomsCount}</td>
                    <td>${x.totalBeds}</td>
                    <td style="color:#059669;font-weight:700;">${x.occupiedBeds}</td>
                    <td style="color:#D97706;font-weight:700;">${x.vacantBeds}</td>
                    <td><strong>${x.occupancyPercent}%</strong></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="pg-card">
          <div class="pg-card-header"><div class="pg-card-title">Room-Wise Occupancy (${occ.roomWise.length} Rooms)</div></div>
          <div class="pg-table-wrap">
            <table class="pg-table">
              <thead>
                <tr><th>PG Property</th><th>Room</th><th>Floor</th><th>Sharing</th><th>Occupied / Total</th><th>Vacant</th><th>Inactive</th><th>Occupancy</th></tr>
              </thead>
              <tbody>
                ${occ.roomWise.map(r => `
                  <tr>
                    <td>${esc(r.pgName)}</td>
                    <td><strong>${esc(r.roomNumber)}</strong></td>
                    <td>${esc(r.floor)}</td>
                    <td>${esc(r.sharingType)}</td>
                    <td><strong>${r.occupiedBeds}</strong> / ${r.totalBeds}</td>
                    <td style="color:#D97706;font-weight:700;">${r.vacantBeds}</td>
                    <td style="color:#64748B;">${r.inactiveBeds}</td>
                    <td><strong>${r.occupancyPercent}%</strong></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (_pgReportUiState.activeTab === 'tenants_insights') {
      tabBodyHtml = `
        <div class="pg-card" style="margin-bottom:16px;">
          <div class="pg-card-header">
            <div class="pg-card-title">Food Preference &amp; Sharing Insights (Historical Rent Preserved)</div>
            <span class="pg-status-badge pg-badge-indigo">With Food: ${fi.withFoodCount} • Without Food: ${fi.withoutFoodCount}</span>
          </div>
          <div class="pg-table-wrap">
            <table class="pg-table">
              <thead>
                <tr><th>Sharing Type</th><th>Active Tenants</th><th>With Food</th><th>Without Food</th><th>Avg With-Food Rent</th><th>Avg Without-Food Rent</th><th>Occupancy %</th></tr>
              </thead>
              <tbody>
                ${fi.sharingDistribution.map(x => `
                  <tr>
                    <td><strong>${esc(x.sharingType)}</strong></td>
                    <td>${x.tenantCount}</td>
                    <td style="color:#15803D;font-weight:700;">${x.withFoodCount}</td>
                    <td style="color:#1D4ED8;font-weight:700;">${x.withoutFoodCount}</td>
                    <td>${x.withFoodAvgActualRent > 0 ? formatInr(x.withFoodAvgActualRent) : (x.configuredWithFoodRent ? `${formatInr(x.configuredWithFoodRent)} (Cfg)` : '—')}</td>
                    <td>${x.withoutFoodAvgActualRent > 0 ? formatInr(x.withoutFoodAvgActualRent) : (x.configuredWithoutFoodRent ? `${formatInr(x.configuredWithoutFoodRent)} (Cfg)` : '—')}</td>
                    <td><strong>${x.occupancyPercent}%</strong> (${x.occupiedBeds}/${x.totalBeds})</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="pg-card">
          <div class="pg-card-header">
            <div class="pg-card-title">Tenant-Wise Financial Report (${ta.rows.length} Tenant(s))</div>
            <div style="display:flex;gap:8px;">
              <button type="button" class="pg-btn pg-btn-secondary" style="padding:5px 10px;font-size:0.76rem;" onclick="exportPgReportExcel('tenant_wise')">Excel</button>
              <button type="button" class="pg-btn pg-btn-secondary" style="padding:5px 10px;font-size:0.76rem;" onclick="previewPgReportPdf('tenant_wise')">PDF</button>
            </div>
          </div>
          <div class="pg-reports-subfilters">
            <input type="text" class="pg-form-control" placeholder="Search tenant, phone, room..." value="${esc(_pgReportUiState.search)}" oninput="updatePgReportFilter('search', this.value)">
            <select class="pg-form-control" onchange="updatePgReportFilter('foodPreference', this.value)">
              <option value="all" ${_pgReportUiState.foodPreference === 'all' ? 'selected' : ''}>All Food Plans</option>
              <option value="With Food" ${_pgReportUiState.foodPreference === 'With Food' ? 'selected' : ''}>With Food</option>
              <option value="Without Food" ${_pgReportUiState.foodPreference === 'Without Food' ? 'selected' : ''}>Without Food</option>
            </select>
            <select class="pg-form-control" onchange="updatePgReportFilter('sharingType', this.value)">
              <option value="all" ${_pgReportUiState.sharingType === 'all' ? 'selected' : ''}>All Sharing</option>
              ${uniqueSharingOpts.map(st => `<option value="${esc(st)}" ${_pgReportUiState.sharingType === st ? 'selected' : ''}>${esc(st)}</option>`).join('')}
            </select>
            <select class="pg-form-control" onchange="updatePgReportFilter('tenantStatus', this.value)">
              <option value="all" ${_pgReportUiState.tenantStatus === 'all' ? 'selected' : ''}>All Tenant Statuses</option>
              <option value="active" ${_pgReportUiState.tenantStatus === 'active' ? 'selected' : ''}>Active</option>
              <option value="inactive" ${_pgReportUiState.tenantStatus === 'inactive' ? 'selected' : ''}>Inactive</option>
              <option value="vacated" ${_pgReportUiState.tenantStatus === 'vacated' ? 'selected' : ''}>Vacated</option>
            </select>
            <select class="pg-form-control" onchange="updatePgReportFilter('paymentStatus', this.value)">
              <option value="all" ${_pgReportUiState.paymentStatus === 'all' ? 'selected' : ''}>All Payment Statuses</option>
              <option value="paid" ${_pgReportUiState.paymentStatus === 'paid' ? 'selected' : ''}>Paid</option>
              <option value="partial" ${_pgReportUiState.paymentStatus === 'partial' ? 'selected' : ''}>Partial</option>
              <option value="unpaid" ${_pgReportUiState.paymentStatus === 'unpaid' ? 'selected' : ''}>Unpaid</option>
            </select>
          </div>
          <div class="pg-table-wrap">
            <table class="pg-table">
              <thead>
                <tr><th>Tenant</th><th>PG • Room • Bed</th><th>Sharing &amp; Food</th><th>Monthly Rent</th><th>Advance / Deposit</th><th>Billed / Paid</th><th>Outstanding</th></tr>
              </thead>
              <tbody>
                ${visibleTenants.length === 0
                  ? `<tr><td colspan="7" style="text-align:center;color:#64748B;padding:24px;">No tenant analytics rows matched your filters.</td></tr>`
                  : visibleTenants.map(r => `
                    <tr>
                      <td><strong>${esc(r.tenantName)}</strong><div style="font-size:0.74rem;color:#64748B;">${esc(r.contact)}</div></td>
                      <td>${esc(r.pgName)}<div style="font-size:0.74rem;color:#4F46E5;">Room ${esc(r.roomNumber)} • ${esc(r.bedNumber)}</div></td>
                      <td>${esc(r.sharingType)} • ${esc(r.foodPreference)}</td>
                      <td style="font-weight:700;">${formatInr(r.applicableMonthlyRent)}</td>
                      <td style="font-size:0.76rem;">Adv: ${esc(r.advanceStatus)}<br>Dep: ${esc(r.depositStatus)}</td>
                      <td>${formatInr(r.totalMonthlyRentBilled)} / <span style="color:#15803D;font-weight:700;">${formatInr(r.totalRentPaid)}</span></td>
                      <td style="font-weight:800;color:${r.outstandingBalance > 0 ? '#DC2626' : '#15803D'};">${formatInr(r.outstandingBalance)}</td>
                    </tr>
                  `).join('')}
              </tbody>
            </table>
          </div>
          ${hasMoreTenants ? `
            <div style="text-align:center;margin-top:12px;">
              <button type="button" class="pg-btn pg-btn-secondary" onclick="showMorePgReportTenants()">Show More Tenants (${ta.rows.length - visibleTenants.length} remaining)</button>
            </div>` : ''}
        </div>
      `;
    }

    workspace.innerHTML = `
      <div class="pg-panel-header" style="margin-bottom:16px;">
        <div>
          <h2 style="font-family:var(--font-heading);font-size:1.35rem;font-weight:800;color:#0F172A;">PG Reports, Financial Analytics &amp; Business Insights</h2>
          <p style="font-size:0.86rem;color:#64748B;margin-top:2px;">Real-time occupancy, monthly rent ledger, advance &amp; escrow deposit separation, and on-demand Excel/PDF exports.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <button type="button" class="pg-btn pg-btn-secondary" onclick="refreshPgReportsData()">↻ Refresh Report</button>
        </div>
      </div>

      ${_pgReportUiState.error ? `<div class="pg-inline-alert pg-inline-alert--error" style="margin-bottom:12px;">${esc(_pgReportUiState.error)}</div>` : ''}

      <div class="pg-reports-controls">
        <div>
          <label class="pg-form-label" style="font-size:0.72rem;margin-bottom:4px;">PG Property</label>
          <select id="pgRptPgSelect" class="pg-form-control" onchange="updatePgReportFilter('pgId', this.value)">
            <option value="all" ${_pgReportUiState.pgId === 'all' ? 'selected' : ''}>All My PG Properties (${pgProps.length})</option>
            ${pgProps.map(pg => `<option value="${esc(pg.id)}" ${_pgReportUiState.pgId === pg.id ? 'selected' : ''}>${esc(pg.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="pg-form-label" style="font-size:0.72rem;margin-bottom:4px;">Period Filter</label>
          <select id="pgRptPeriodMode" class="pg-form-control" onchange="updatePgReportFilter('periodMode', this.value)">
            <option value="all" ${_pgReportUiState.periodMode === 'all' ? 'selected' : ''}>All Time</option>
            <option value="monthly" ${_pgReportUiState.periodMode === 'monthly' ? 'selected' : ''}>Monthly</option>
            <option value="yearly" ${_pgReportUiState.periodMode === 'yearly' ? 'selected' : ''}>Yearly</option>
            <option value="custom" ${_pgReportUiState.periodMode === 'custom' ? 'selected' : ''}>Custom Date Range</option>
          </select>
        </div>
        ${_pgReportUiState.periodMode === 'monthly' ? `
          <div>
            <label class="pg-form-label" style="font-size:0.72rem;margin-bottom:4px;">Billing Month</label>
            <input type="month" id="pgRptMonth" class="pg-form-control" value="${esc(_pgReportUiState.month)}" onchange="updatePgReportFilter('month', this.value)">
          </div>` : ''}
        ${_pgReportUiState.periodMode === 'yearly' ? `
          <div>
            <label class="pg-form-label" style="font-size:0.72rem;margin-bottom:4px;">Year</label>
            <input type="number" id="pgRptYear" class="pg-form-control" min="2020" max="2099" value="${esc(_pgReportUiState.year)}" onchange="updatePgReportFilter('year', this.value)">
          </div>` : ''}
        ${_pgReportUiState.periodMode === 'custom' ? `
          <div>
            <label class="pg-form-label" style="font-size:0.72rem;margin-bottom:4px;">Start Date</label>
            <input type="date" id="pgRptStartDate" class="pg-form-control" value="${esc(_pgReportUiState.startDate)}" onchange="updatePgReportFilter('startDate', this.value)">
          </div>
          <div>
            <label class="pg-form-label" style="font-size:0.72rem;margin-bottom:4px;">End Date</label>
            <input type="date" id="pgRptEndDate" class="pg-form-control" value="${esc(_pgReportUiState.endDate)}" onchange="updatePgReportFilter('endDate', this.value)">
          </div>` : ''}

        <div class="pg-report-export-bar">
          <div>
            <label class="pg-form-label" style="font-size:0.72rem;margin-bottom:4px;">Export Report Type</label>
            <select id="pgRptExportType" class="pg-form-control" onchange="updatePgReportFilter('exportType', this.value)">
              ${Object.keys(exp.REPORT_TITLES).map(k => `<option value="${esc(k)}" ${_pgReportUiState.exportType === k ? 'selected' : ''}>${esc(exp.REPORT_TITLES[k].replace(/^PG\s+/, ''))}</option>`).join('')}
            </select>
          </div>
          <button type="button" class="pg-btn pg-btn-secondary" onclick="exportPgReportExcel()">Download Excel (.xlsx)</button>
          <button type="button" class="pg-btn pg-btn-primary" onclick="previewPgReportPdf()">Preview / Download PDF</button>
        </div>
      </div>

      <div class="pg-reports-kpi-grid">
        <div class="pg-finance-pill-card"><div><div class="pg-finance-pill-label">Total Rent Billed</div><div class="pg-finance-pill-value">${formatInr(s.totalRentBilled)}</div></div><span class="pg-status-badge pg-badge-indigo">Bills</span></div>
        <div class="pg-finance-pill-card"><div><div class="pg-finance-pill-label">Total Rent Collected</div><div class="pg-finance-pill-value pg-val-green">${formatInr(s.totalRentCollected)}</div></div><span class="pg-status-badge pg-status-paid">Monthly</span></div>
        <div class="pg-finance-pill-card"><div><div class="pg-finance-pill-label">Total Outstanding</div><div class="pg-finance-pill-value pg-val-orange">${formatInr(s.totalOutstanding)}</div></div><span class="pg-status-badge pg-status-unpaid">Due</span></div>
        <div class="pg-finance-pill-card"><div><div class="pg-finance-pill-label">Active Tenants</div><div class="pg-finance-pill-value">${s.activeTenants}</div></div><span class="pg-status-badge pg-badge-indigo">Residents</span></div>
        <div class="pg-finance-pill-card"><div><div class="pg-finance-pill-label">Beds (Occ / Vac)</div><div class="pg-finance-pill-value">${s.occupiedBeds} / ${s.vacantBeds}</div></div><span class="pg-status-badge pg-status-paid">${s.totalBeds} Total</span></div>
        <div class="pg-finance-pill-card"><div><div class="pg-finance-pill-label">Occupancy %</div><div class="pg-finance-pill-value">${s.occupancyPercent}%</div></div><span class="pg-status-badge pg-status-partial">${s.totalRooms} Rooms</span></div>
      </div>

      <div class="pg-billing-separation-strip" style="margin-bottom:16px;">
        <div class="pg-sep-item"><span>Monthly Rent Collected</span><strong style="color:#15803D;">${formatInr(s.totalRentCollected)}</strong></div>
        <div class="pg-sep-item"><span>Advance Rent Held (Separate)</span><strong style="color:#4F46E5;">${formatInr(s.advanceRentHeld)}</strong></div>
        <div class="pg-sep-item"><span>Security Deposits Held (Escrow — Not Rent Income)</span><strong style="color:#7C3AED;">${formatInr(s.securityDepositsHeld)}</strong></div>
      </div>

      <div class="pg-reports-tabs">
        <button type="button" class="pg-tab-btn ${_pgReportUiState.activeTab === 'financials' ? 'active' : ''}" onclick="switchPgReportTab('financials')">Monthly Collection &amp; Outstanding</button>
        <button type="button" class="pg-tab-btn ${_pgReportUiState.activeTab === 'advance_deposits' ? 'active' : ''}" onclick="switchPgReportTab('advance_deposits')">Advance &amp; Security Deposits</button>
        <button type="button" class="pg-tab-btn ${_pgReportUiState.activeTab === 'occupancy_pg' ? 'active' : ''}" onclick="switchPgReportTab('occupancy_pg')">Occupancy &amp; PG Comparison</button>
        <button type="button" class="pg-tab-btn ${_pgReportUiState.activeTab === 'tenants_insights' ? 'active' : ''}" onclick="switchPgReportTab('tenants_insights')">Tenant Analytics &amp; Food Insights</button>
      </div>

      ${tabBodyHtml}
    `;
  }

  // =========================================================================
  // PHASE 6: BED TRANSFER WORKFLOW & TRANSFER HISTORY UI
  // =========================================================================
  const _pgTransferUiState = {
    tab: 'transfer',
    tenantSearch: '',
    selectedTenantId: '',
    toPgId: '',
    toRoomId: '',
    toBedId: '',
    toFoodPreference: '',
    transferDate: todayIsoDate(),
    reason: '',
    settlementChoice: 'next_bill_credit',
    additionalAdvanceCollected: '',
    allowDeferredAdvance: false,
    refundAmount: '',
    paymentMethod: 'UPI',
    transactionReference: '',
    paymentDate: todayIsoDate(),
    reviewMode: false,
    isSubmitting: false,
    lastCompletedTransfer: null,
    historySearch: '',
    historyPgFilter: 'all',
    _syncedKey: ''
  };

  window.openPgBedTransferForTenant = function (tenantId) {
    _pgTransferUiState.tab = 'transfer';
    _pgTransferUiState.selectedTenantId = tenantId || '';
    _pgTransferUiState.toBedId = '';
    _pgTransferUiState.reviewMode = false;
    _pgTransferUiState.lastCompletedTransfer = null;
    _pgTransferUiState._syncedKey = '';
    navigatePgRoute('bed-transfer');
  };

  window.switchPgTransferTab = function (tab) {
    _pgTransferUiState.tab = tab === 'history' ? 'history' : 'transfer';
    _pgTransferUiState.reviewMode = false;
    renderPgBedTransferPanel();
  };

  window.updatePgTransferTenantSearch = function (val) {
    _pgTransferUiState.tenantSearch = String(val || '');
    renderPgBedTransferPanel();
  };

  window.selectPgTransferTenant = function (tenantId) {
    const t = (svc().state.pgTenants || []).find(x => x.id === tenantId);
    _pgTransferUiState.selectedTenantId = tenantId;
    _pgTransferUiState.toPgId = t ? t.pgId : '';
    _pgTransferUiState.toRoomId = '';
    _pgTransferUiState.toBedId = '';
    _pgTransferUiState.toFoodPreference = '';
    _pgTransferUiState.transactionReference = '';
    _pgTransferUiState.additionalAdvanceCollected = '';
    _pgTransferUiState.refundAmount = '';
    _pgTransferUiState.allowDeferredAdvance = false;
    _pgTransferUiState.reviewMode = false;
    _pgTransferUiState.lastCompletedTransfer = null;
    _pgTransferUiState._syncedKey = '';
    renderPgBedTransferPanel();
  };

  window.selectPgTransferDestPg = function (pgId) {
    _pgTransferUiState.toPgId = pgId;
    _pgTransferUiState.toRoomId = '';
    _pgTransferUiState.toBedId = '';
    _pgTransferUiState.toFoodPreference = '';
    _pgTransferUiState.reviewMode = false;
    _pgTransferUiState._syncedKey = '';
    renderPgBedTransferPanel();
  };

  window.selectPgTransferDestRoom = function (roomId) {
    _pgTransferUiState.toRoomId = roomId;
    _pgTransferUiState.toBedId = '';
    _pgTransferUiState.reviewMode = false;
    _pgTransferUiState._syncedKey = '';
    renderPgBedTransferPanel();
  };

  window.selectPgTransferDestBed = function (bedId) {
    const t = (svc().state.pgTenants || []).find(x => x.id === _pgTransferUiState.selectedTenantId);
    const bed = (svc().state.pgBeds || []).find(b => b.id === bedId);
    if (!bed || bed.status !== 'vacant' || bed.currentTenantId || (t && bed.id === t.bedId)) {
      toast('Only vacant beds other than current bed can be selected.', 'error');
      return;
    }
    _pgTransferUiState.toBedId = bedId;
    _pgTransferUiState.reviewMode = false;
    _pgTransferUiState._syncedKey = '';
    renderPgBedTransferPanel();
  };

  window.selectPgTransferDestFood = function (foodPref) {
    _pgTransferUiState.toFoodPreference = foodPref;
    _pgTransferUiState.reviewMode = false;
    _pgTransferUiState._syncedKey = '';
    renderPgBedTransferPanel();
  };

  window.updatePgTransferField = function (field, value, rerender) {
    _pgTransferUiState[field] = value;
    if (field === 'paymentMethod' && value === 'Cash') {
      _pgTransferUiState.transactionReference = '';
    }
    if (field !== 'reviewMode') {
      _pgTransferUiState.reviewMode = false;
    }
    if (rerender) {
      renderPgBedTransferPanel();
    } else {
      const errEl = document.getElementById('pgTransferValidationBanner');
      const btn = document.getElementById('pgTransferActionBtn');
      const stateInfo = validateCurrentTransferUiState();
      if (errEl) {
        errEl.style.display = stateInfo.error ? 'block' : 'none';
        errEl.textContent = stateInfo.error || '';
      }
      if (btn) btn.disabled = Boolean(stateInfo.error || !stateInfo.preview || _pgTransferUiState.isSubmitting);
    }
  };

  window.togglePgTransferReview = function (open) {
    const info = validateCurrentTransferUiState();
    if (open && info.error) {
      toast(info.error, 'error');
      return;
    }
    _pgTransferUiState.reviewMode = Boolean(open);
    renderPgBedTransferPanel();
  };

  window.confirmExecutePgBedTransfer = async function () {
    if (_pgTransferUiState.isSubmitting) return;
    const info = validateCurrentTransferUiState();
    if (info.error || !info.preview) {
      toast(info.error || 'Please complete required transfer & settlement details.', 'error');
      return;
    }
    _pgTransferUiState.isSubmitting = true;
    const btn = document.getElementById('pgTransferFinalConfirmBtn');
    if (btn) { btn.disabled = true; btn.textContent = 'Processing Transfer...'; }

    try {
      const ui = _pgTransferUiState;
      const prev = info.preview;
      const result = await svc().executePgBedTransfer({
        pgTenantId: ui.selectedTenantId,
        toPgId: ui.toPgId,
        toRoomId: ui.toRoomId,
        toBedId: ui.toBedId,
        toFoodPreference: prev.newFoodPreference,
        transferDate: ui.transferDate,
        reason: ui.reason,
        settlementChoice: prev.settlementCase === 'lower' && prev.excessAdvanceAmount > 0 ? ui.settlementChoice : 'none',
        additionalAdvanceCollected: prev.settlementCase === 'higher' && prev.additionalAdvanceRequired > 0
          ? (ui.allowDeferredAdvance ? 0 : Number(ui.additionalAdvanceCollected || 0))
          : 0,
        allowDeferredAdvance: Boolean(ui.allowDeferredAdvance),
        refundAmount: prev.settlementCase === 'lower' && ui.settlementChoice === 'refund' ? Number(ui.refundAmount || 0) : 0,
        paymentMethod: ui.paymentMethod,
        transactionReference: ui.transactionReference,
        paymentDate: ui.paymentDate || ui.transferDate,
        idempotencyKey: `tr_${ui.selectedTenantId}_${ui.toBedId}_${ui.transferDate}_${Date.now()}`
      });

      _pgTransferUiState.lastCompletedTransfer = result.transfer;
      _pgTransferUiState.toBedId = '';
      _pgTransferUiState.toRoomId = '';
      _pgTransferUiState.reviewMode = false;
      _pgTransferUiState.reason = '';
      _pgTransferUiState.transactionReference = '';
      toast(`Transfer ${result.transfer.transferNumber} completed! Bed updated & new rent effective immediately from ${result.transfer.transferDate}.`, 'success');
      renderPgBedTransferPanel();
    } catch (err) {
      toast(err.message || 'Unable to complete bed transfer.', 'error');
      renderPgBedTransferPanel();
    } finally {
      _pgTransferUiState.isSubmitting = false;
    }
  };

  function validateCurrentTransferUiState() {
    const ui = _pgTransferUiState;
    if (!ui.selectedTenantId) return { error: 'Select an active PG tenant to transfer.', preview: null };
    if (!ui.toPgId || !ui.toRoomId || !ui.toBedId) return { error: 'Select a destination PG property, room, and vacant bed.', preview: null };

    let preview;
    try {
      preview = svc().previewPgBedTransferSettlement({
        pgTenantId: ui.selectedTenantId,
        toPgId: ui.toPgId,
        toRoomId: ui.toRoomId,
        toBedId: ui.toBedId,
        toFoodPreference: ui.toFoodPreference,
        transferDate: ui.transferDate
      });
    } catch (e) {
      return { error: e.message || 'Invalid transfer selection.', preview: null };
    }

    const syncKey = `${preview.tenant.id}:${preview.toBed.id}:${preview.newFoodPreference}:${preview.transferDate}`;
    if (ui._syncedKey !== syncKey) {
      ui._syncedKey = syncKey;
      ui.additionalAdvanceCollected = String(preview.additionalAdvanceRequired || 0);
      ui.refundAmount = String(preview.excessAdvanceAmount || 0);
      if (preview.settlementCase === 'lower' && preview.excessAdvanceAmount > 0 && ui.settlementChoice !== 'refund') {
        ui.settlementChoice = 'next_bill_credit';
      }
    }

    if (preview.settlementCase === 'higher' && preview.additionalAdvanceRequired > 0) {
      const amt = ui.allowDeferredAdvance ? 0 : Number(ui.additionalAdvanceCollected || 0);
      if (isNaN(amt) || amt < 0) return { error: 'Collected advance amount cannot be negative.', preview };
      if (amt > preview.additionalAdvanceRequired) {
        return { error: `Collected amount cannot exceed required ₹${preview.additionalAdvanceRequired.toLocaleString('en-IN')}.`, preview };
      }
      if (amt <= 0 && !ui.allowDeferredAdvance) {
        return { error: `Enter collection amount (up to ₹${preview.additionalAdvanceRequired.toLocaleString('en-IN')}) or check Defer Additional Advance.`, preview };
      }
      if (amt > 0 && ui.paymentMethod === 'UPI' && !String(ui.transactionReference || '').trim()) {
        return { error: 'Transaction ID / UTR is mandatory for UPI advance collection.', preview };
      }
    } else if (preview.settlementCase === 'lower' && preview.excessAdvanceAmount > 0) {
      if (ui.settlementChoice !== 'next_bill_credit' && ui.settlementChoice !== 'refund') {
        return { error: 'Choose either Next-Bill Credit Adjustment or Refund to Tenant.', preview };
      }
      if (ui.settlementChoice === 'refund') {
        const refAmt = Number(ui.refundAmount || 0);
        if (isNaN(refAmt) || refAmt <= 0 || refAmt > preview.excessAdvanceAmount) {
          return { error: `Refund amount must be between ₹1 and ₹${preview.excessAdvanceAmount.toLocaleString('en-IN')}.`, preview };
        }
        if (ui.paymentMethod === 'UPI' && !String(ui.transactionReference || '').trim()) {
          return { error: 'Transaction ID / UTR is mandatory for UPI refund.', preview };
        }
      }
    }

    return { error: null, preview };
  }

  function renderPgBedTransferPanel() {
    const container = document.getElementById('pgBedTransferWorkspace');
    if (!container) return;

    const st = svc().state;
    const ui = _pgTransferUiState;
    const allProps = st.pgProperties || [];
    const activeTenants = (st.pgTenants || []).filter(t => !t.status || t.status === 'active');
    const allTransfers = typeof svc().getOwnerPgTransferHistory === 'function'
      ? svc().getOwnerPgTransferHistory('all')
      : [];

    if (!ui.selectedTenantId && activeTenants.length > 0) {
      const preferred = activeTenants.find(t => t.pgId === (st.activePgProperty && st.activePgProperty.id)) || activeTenants[0];
      ui.selectedTenantId = preferred.id;
      ui.toPgId = preferred.pgId;
    }
    if (!ui.toPgId && allProps.length > 0) {
      ui.toPgId = (st.activePgProperty && st.activePgProperty.id) || allProps[0].id;
    }

    const qTenant = ui.tenantSearch.trim().toLowerCase();
    const filteredTenants = activeTenants.filter(t => {
      if (!qTenant) return true;
      return String(t.name || '').toLowerCase().includes(qTenant) || String(t.mobile || '').includes(qTenant);
    });
    const selTenant = activeTenants.find(t => t.id === ui.selectedTenantId) || null;
    const selPg = selTenant ? allProps.find(p => p.id === selTenant.pgId) : null;
    const selLedger = selTenant && typeof svc().computeTenantAdvanceLedger === 'function'
      ? svc().computeTenantAdvanceLedger(selTenant.id)
      : { existingAdvanceBalance: 0, securityDepositHeld: 0, availableCreditBalance: 0 };

    const destPg = allProps.find(p => p.id === ui.toPgId) || null;
    const destRooms = (st.pgRooms || [])
      .filter(r => r.pgId === ui.toPgId)
      .slice()
      .sort((a, b) => String(a.roomNumber || '').localeCompare(String(b.roomNumber || ''), undefined, { numeric: true }));
    if (ui.toRoomId && !destRooms.some(r => r.id === ui.toRoomId)) ui.toRoomId = '';
    const destRoom = destRooms.find(r => r.id === ui.toRoomId) || null;
    const destBeds = destRoom
      ? (st.pgBeds || [])
          .filter(b => b.roomId === destRoom.id && b.pgId === ui.toPgId)
          .slice()
          .sort((a, b) => String(a.bedNumber || '').localeCompare(String(b.bedNumber || ''), undefined, { numeric: true }))
      : [];
    const allowedFoods = destPg ? svc().getAllowedFoodPreferences(destPg) : ['With Food'];
    if (!ui.toFoodPreference || !allowedFoods.includes(ui.toFoodPreference)) {
      const pref = selTenant && allowedFoods.includes(selTenant.foodPreference) ? selTenant.foodPreference : allowedFoods[0];
      ui.toFoodPreference = pref;
    }

    const valInfo = validateCurrentTransferUiState();
    const preview = valInfo.preview;
    const valError = valInfo.error;

    const historyPgFilter = ui.historyPgFilter || 'all';
    const hQ = ui.historySearch.trim().toLowerCase();
    const filteredHistory = allTransfers.filter(tr => {
      if (historyPgFilter !== 'all' && tr.fromPgId !== historyPgFilter && tr.toPgId !== historyPgFilter) return false;
      if (!hQ) return true;
      return String(tr.tenantName || '').toLowerCase().includes(hQ) ||
        String(tr.tenantMobile || '').includes(hQ) ||
        String(tr.transferNumber || '').toLowerCase().includes(hQ) ||
        String(tr.fromRoomNumber || '').toLowerCase().includes(hQ) ||
        String(tr.toRoomNumber || '').toLowerCase().includes(hQ);
    });

    const headerHtml = `
      <div class="pg-panel-header">
        <div>
          <div class="pg-panel-title">Bed Transfer &amp; Financial Settlement</div>
          <div class="pg-panel-sub">Immediate physical bed move • Same-day pro-rata rent effective on transfer date • Immutable Option B history</div>
        </div>
        <div class="pg-reports-tabs" style="margin-bottom:0;">
          <button type="button" class="pg-tab-btn ${ui.tab === 'transfer' ? 'active' : ''}" onclick="switchPgTransferTab('transfer')">New Bed Transfer</button>
          <button type="button" class="pg-tab-btn ${ui.tab === 'history' ? 'active' : ''}" onclick="switchPgTransferTab('history')">Transfer History (${allTransfers.length})</button>
        </div>
      </div>
    `;

    if (ui.tab === 'history') {
      container.innerHTML = `
        ${headerHtml}
        <div class="pg-transfer-card">
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;align-items:center;">
            <input type="text" class="form-control" style="max-width:300px;" placeholder="Search tenant, mobile, ref # or room..." value="${esc(ui.historySearch)}" oninput="updatePgTransferField('historySearch', this.value, true)">
            <select class="form-control" style="max-width:240px;" onchange="updatePgTransferField('historyPgFilter', this.value, true)">
              <option value="all" ${historyPgFilter === 'all' ? 'selected' : ''}>All PG Properties</option>
              ${allProps.map(p => `<option value="${esc(p.id)}" ${historyPgFilter === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
            </select>
          </div>
          ${filteredHistory.length === 0 ? `<div class="pg-empty-box">No bed transfer records found matching your filter.</div>` : `
            <div class="pg-table-wrap">
              <table class="pg-table">
                <thead>
                  <tr>
                    <th>Transfer Ref &amp; Date</th>
                    <th>Tenant</th>
                    <th>Previous PG &amp; Bed</th>
                    <th>New PG &amp; Bed</th>
                    <th>Rent &amp; Food</th>
                    <th>Rent Effective</th>
                    <th>Financial Settlement</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredHistory.map(tr => `
                    <tr>
                      <td><strong style="white-space:nowrap;">${esc(tr.transferNumber || tr.id)}</strong><div style="font-size:0.74rem;color:#64748B;">${esc(tr.transferDate)}</div></td>
                      <td><strong>${esc(tr.tenantName)}</strong><div style="font-size:0.74rem;color:#64748B;">${esc(tr.tenantMobile || '—')}</div></td>
                      <td>${esc(tr.fromPgName)}<div style="font-size:0.74rem;color:#64748B;">Rm ${esc(tr.fromRoomNumber)} • ${esc(tr.fromBedNumber)}</div></td>
                      <td><strong>${esc(tr.toPgName)}</strong>${tr.isCrossPg ? ' <span class="pg-status-badge pg-badge-purple" style="font-size:0.65rem;white-space:nowrap;">Cross-PG</span>' : ''}<div style="font-size:0.74rem;color:#4F46E5;">Rm ${esc(tr.toRoomNumber)} • ${esc(tr.toBedNumber)}</div></td>
                      <td>${formatInr(tr.previousMonthlyRent)} → <strong>${formatInr(tr.newMonthlyRent)}</strong><div style="font-size:0.74rem;color:#64748B;">${esc(tr.oldFoodPreference)} → ${esc(tr.newFoodPreference)}</div></td>
                      <td><span class="pg-status-badge pg-badge-indigo" style="white-space:nowrap;">${esc(tr.rentEffectiveDate || tr.transferDate)}</span></td>
                      <td style="font-size:0.77rem;max-width:240px;">${esc(tr.settlementSummary || '—')}</td>
                      <td><button type="button" class="pg-btn pg-btn-secondary" style="padding:4px 9px;font-size:0.75rem;" onclick="openPgTenantProfile('${esc(tr.pgTenantId)}')">Profile</button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      `;
      return;
    }

    const doneBannerHtml = ui.lastCompletedTransfer ? `
      <div class="pg-alert-banner pg-alert-success" style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <strong>Transfer Completed — Ref: ${esc(ui.lastCompletedTransfer.transferNumber)}</strong><br>
          ${esc(ui.lastCompletedTransfer.tenantName)} moved to <strong>${esc(ui.lastCompletedTransfer.toPgName)} (Rm ${esc(ui.lastCompletedTransfer.toRoomNumber)} • ${esc(ui.lastCompletedTransfer.toBedNumber)})</strong> on ${esc(ui.lastCompletedTransfer.transferDate)}.
          New rent (${formatInr(ui.lastCompletedTransfer.newMonthlyRent)}/mo) is effective immediately from <strong>${esc(ui.lastCompletedTransfer.rentEffectiveDate || ui.lastCompletedTransfer.transferDate)}</strong>.
        </div>
        <div style="display:flex;gap:8px;">
          <button type="button" class="pg-btn pg-btn-secondary" style="padding:5px 10px;font-size:0.78rem;" onclick="openPgTenantProfile('${esc(ui.lastCompletedTransfer.pgTenantId)}')">View Profile</button>
          <button type="button" class="pg-btn pg-btn-primary" style="padding:5px 10px;font-size:0.78rem;" onclick="switchPgTransferTab('history')">View Transfer History</button>
        </div>
      </div>
    ` : '';

    const methodNeedsRef = ui.paymentMethod !== 'Cash';
    const refReqStar = ui.paymentMethod === 'UPI' ? ' <span style="color:#EF4444;">*</span>' : ' (Optional)';

    container.innerHTML = `
      ${headerHtml}
      ${doneBannerHtml}

      ${activeTenants.length === 0 ? `<div class="pg-empty-box">No active PG tenants found to transfer. Register a PG tenant first.</div>` : `
        <div class="pg-transfer-grid">
          <!-- LEFT COLUMN: TENANT & DESTINATION SELECTION -->
          <div style="display:flex;flex-direction:column;gap:16px;">
            <div class="pg-transfer-card">
              <div class="pg-card-title" style="margin-bottom:10px;">1. Select Active Tenant</div>
              <div class="pg-transfer-field-row">
                <div>
                  <label class="form-label" style="font-size:0.75rem;">Filter Tenant</label>
                  <input type="text" class="form-control" placeholder="Search name or mobile..." value="${esc(ui.tenantSearch)}" oninput="updatePgTransferTenantSearch(this.value)">
                </div>
                <div>
                  <label class="form-label" style="font-size:0.75rem;">Resident *</label>
                  <select id="pgTransferTenantSelect" class="form-control" onchange="selectPgTransferTenant(this.value)">
                    ${filteredTenants.map(t => {
                      const tPg = allProps.find(p => p.id === t.pgId);
                      return `<option value="${esc(t.id)}" ${t.id === ui.selectedTenantId ? 'selected' : ''}>${esc(t.name)} (${esc(tPg ? tPg.name : '')} • Rm ${esc(t.roomNumber)} ${esc(t.bedNumber)})</option>`;
                    }).join('')}
                  </select>
                </div>
              </div>
              ${selTenant ? `
                <div class="pg-profile-kv-grid" style="margin-top:12px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:10px 12px;">
                  <div class="pg-profile-kv"><span>Current PG</span><strong>${esc(selPg ? selPg.name : '—')}</strong></div>
                  <div class="pg-profile-kv"><span>Room &amp; Bed</span><strong>Rm ${esc(selTenant.roomNumber)} • ${esc(selTenant.bedNumber)}</strong></div>
                  <div class="pg-profile-kv"><span>Current Rent &amp; Plan</span><strong>${formatInr(selTenant.applicableMonthlyRent ?? selTenant.monthlyRent)}/mo (${esc(selTenant.sharingType)} • ${esc(selTenant.foodPreference)})</strong></div>
                  <div class="pg-profile-kv"><span>Existing Advance Ledger</span><strong>${formatInr(selLedger.existingAdvanceLedgerBalance ?? selLedger.existingAdvanceBalance)}</strong></div>
                  <div class="pg-profile-kv"><span>Advance Utilized / Available</span><strong style="color:#4F46E5;">Used ${formatInr(selLedger.advanceUtilized || 0)} • Avail ${formatInr(selLedger.availableAdvanceBalance ?? selLedger.existingAdvanceBalance)}</strong></div>
                  <div class="pg-profile-kv" style="grid-column:1/-1;"><span>Security Deposit (Escrow — Preserved Untouched)</span><strong style="color:#7C3AED;">${formatInr(selLedger.securityDepositHeld)}</strong></div>
                </div>
              ` : ''}
            </div>

            <div class="pg-transfer-card">
              <div class="pg-card-title" style="margin-bottom:10px;">2. Destination PG, Room &amp; Vacant Bed</div>
              <div class="pg-transfer-field-row--even">
                <div>
                  <label class="form-label" style="font-size:0.75rem;">Destination PG Property *</label>
                  <select id="pgTransferDestPgSelect" class="form-control" onchange="selectPgTransferDestPg(this.value)">
                    ${allProps.map(p => `<option value="${esc(p.id)}" ${p.id === ui.toPgId ? 'selected' : ''}>${esc(p.name)}${selTenant && p.id !== selTenant.pgId ? ' (Cross-PG)' : ''}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="form-label" style="font-size:0.75rem;">Destination Room *</label>
                  <select id="pgTransferDestRoomSelect" class="form-control" onchange="selectPgTransferDestRoom(this.value)">
                    <option value="">-- Select Room --</option>
                    ${destRooms.map(r => {
                      const vCount = (st.pgBeds || []).filter(b => b.roomId === r.id && b.status === 'vacant' && !b.currentTenantId && (!selTenant || b.id !== selTenant.bedId)).length;
                      return `<option value="${esc(r.id)}" ${r.id === ui.toRoomId ? 'selected' : ''}>Room ${esc(r.roomNumber)} (${esc(r.sharingName || r.sharingType)}) — ${vCount} vacant</option>`;
                    }).join('')}
                  </select>
                </div>
              </div>

              <div style="margin-top:12px;">
                <label class="form-label" style="font-size:0.75rem;">Select Vacant Bed *</label>
                ${!destRoom ? `<div style="font-size:0.82rem;color:#64748B;padding:8px 0;">Choose a destination room to view available vacant beds.</div>` : `
                  <div class="pg-transfer-bed-grid">
                    ${destBeds.map(b => {
                      const isCurr = selTenant && b.id === selTenant.bedId;
                      const isVac = b.status === 'vacant' && !b.currentTenantId && !isCurr;
                      const isSel = b.id === ui.toBedId;
                      return `
                        <button type="button" class="pg-transfer-bed-btn ${isSel ? 'selected' : ''}" ${!isVac ? 'disabled' : ''} onclick="selectPgTransferDestBed('${esc(b.id)}')">
                          <div style="font-weight:800;font-size:0.86rem;">${esc(b.bedNumber)}</div>
                          <div style="font-size:0.72rem;margin-top:2px;color:${isVac ? '#16A34A' : '#94A3B8'};font-weight:700;">
                            ${isCurr ? 'Current Bed' : (isVac ? 'Vacant • Select' : `${esc(b.status || 'Occupied')}`)}
                          </div>
                        </button>
                      `;
                    }).join('')}
                  </div>
                `}
              </div>

              <div style="margin-top:12px;">
                <label class="form-label" style="font-size:0.75rem;">Destination Food Preference (${esc(destPg ? destPg.foodAvailability : 'Both')}) *</label>
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">
                  ${allowedFoods.map(f => `
                    <button type="button" class="pg-tab-btn ${ui.toFoodPreference === f ? 'active' : ''}" onclick="selectPgTransferDestFood('${esc(f)}')">${esc(f)}</button>
                  `).join('')}
                </div>
              </div>
            </div>

            <div class="pg-transfer-card">
              <div class="pg-card-title" style="margin-bottom:10px;">3. Transfer Date &amp; Reason (Same-Day Pro-Rata Effective)</div>
              <div class="pg-transfer-field-row">
                <div>
                  <label class="form-label" style="font-size:0.75rem;">Transfer Date (Effective Date) *</label>
                  <input type="date" id="pgTransferDateInput" class="form-control" value="${esc(ui.transferDate)}" onchange="updatePgTransferField('transferDate', this.value, true)">
                </div>
                <div>
                  <label class="form-label" style="font-size:0.75rem;">Reason (Optional)</label>
                  <input type="text" id="pgTransferReasonInput" class="form-control" placeholder="e.g. Upgraded to quieter room / single occupancy" value="${esc(ui.reason)}" oninput="updatePgTransferField('reason', this.value, false)">
                </div>
              </div>
              <div class="pg-alert-banner pg-alert-info" style="margin-top:10px;font-size:0.8rem;">
                <strong>Same-Day Pro-Rata Rule:</strong> New bed rent becomes effective on <strong>${esc(ui.transferDate)}</strong> (days before transfer billed at old rate; days from transfer date through month end billed at new rate). Historical generated bills are never modified.
              </div>
            </div>
          </div>

          <!-- RIGHT COLUMN: COMPARISON, FINANCIAL SETTLEMENT ENGINE & CONFIRMATION -->
          <div style="display:flex;flex-direction:column;gap:16px;">
            ${!preview ? `
              <div class="pg-transfer-card">
                <div class="pg-card-title" style="margin-bottom:8px;">4. Financial Settlement Breakdown</div>
                <div class="pg-empty-box">${esc(valError || 'Select tenant and vacant destination bed to preview rent comparison & advance settlement.')}</div>
              </div>
            ` : `
              <div class="pg-transfer-card">
                <div class="pg-card-title" style="margin-bottom:10px;">4. Rent &amp; Allocation Comparison</div>
                <div class="pg-transfer-compare">
                  <div class="pg-transfer-side">
                    <div style="font-size:0.7rem;font-weight:700;text-transform:uppercase;color:#64748B;">Current Allocation</div>
                    <div style="font-weight:800;font-size:0.95rem;color:#0F172A;margin-top:2px;">${esc(preview.fromPg.name)}</div>
                    <div style="font-size:0.8rem;color:#475569;">Rm ${esc(preview.tenant.roomNumber)} • ${esc(preview.tenant.bedNumber)}</div>
                    <div style="font-size:0.78rem;color:#64748B;margin-top:3px;">${esc(preview.oldSharingType)} • ${esc(preview.oldFoodPreference)}</div>
                    <div style="font-size:1.05rem;font-weight:800;color:#0F172A;margin-top:6px;">${formatInr(preview.existingMonthlyRent)}<span style="font-size:0.74rem;font-weight:600;color:#64748B;">/mo</span></div>
                  </div>
                  <div class="pg-transfer-arrow">→</div>
                  <div class="pg-transfer-side pg-transfer-side--new">
                    <div style="font-size:0.7rem;font-weight:700;text-transform:uppercase;color:#4338CA;">Destination (${esc(preview.transferDate)})</div>
                    <div style="font-weight:800;font-size:0.95rem;color:#1E1B4B;margin-top:2px;">${esc(preview.toPg.name)}</div>
                    <div style="font-size:0.8rem;color:#312E81;">Rm ${esc(preview.toRoom.roomNumber)} • ${esc(preview.toBed.bedNumber)}</div>
                    <div style="font-size:0.78rem;color:#4338CA;margin-top:3px;">${esc(preview.newSharingType)} • ${esc(preview.newFoodPreference)}</div>
                    <div style="font-size:1.05rem;font-weight:800;color:#4F46E5;margin-top:6px;">${formatInr(preview.newMonthlyRent)}<span style="font-size:0.74rem;font-weight:600;color:#4338CA;">/mo</span></div>
                  </div>
                </div>

                <div style="padding:10px 12px;border-radius:10px;background:#F8FAFC;border:1px solid #E2E8F0;margin-bottom:10px;font-size:0.79rem;">
                  <div style="font-weight:800;color:#1E1B4B;margin-bottom:5px;">Same-Day Pro-Rata Breakdown (${esc(formatBillMonthLabel(preview.transferMonth))} • ${preview.proration.totalDaysInMonth} days)</div>
                  <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:2px;">
                    <span style="color:#475569;">Old-Rate Period (${preview.proration.oldDays > 0 ? `${esc(preview.proration.oldPeriodStart)}..${esc(preview.proration.oldPeriodEnd)} (${preview.proration.oldDays}d)` : '0 days — 1st of month'}):</span>
                    <strong>${formatInr(preview.proration.proratedOldRent)}</strong>
                  </div>
                  <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:2px;">
                    <span style="color:#4338CA;">New-Rate Period (${esc(preview.proration.newPeriodStart)}..${esc(preview.proration.newPeriodEnd)} • ${preview.proration.newDays}d):</span>
                    <strong style="color:#4F46E5;">${formatInr(preview.proration.proratedNewRent)}</strong>
                  </div>
                  <div style="display:flex;justify-content:space-between;gap:8px;padding-top:4px;margin-top:4px;border-top:1px dashed #CBD5E1;">
                    <span><strong>Prorated Month Total (${preview.currentMonthAlreadyBilled ? `Bill ${esc(preview.existingCurrentMonthBillNumber)} Exists` : 'Unbilled Month'}):</strong></span>
                    <strong>${formatInr(preview.proration.proratedMonthTotal)} (${preview.proration.proratedDelta >= 0 ? '+' : ''}${formatInr(preview.proration.proratedDelta)} vs old)</strong>
                  </div>
                </div>

                <div class="pg-profile-kv-grid" style="margin-bottom:12px;">
                  <div class="pg-profile-kv"><span>Advance Ledger / Used</span><strong>${formatInr(preview.existingAdvanceLedgerBalance)} / Used ${formatInr(preview.advanceUtilized)}</strong></div>
                  <div class="pg-profile-kv"><span>Available Advance Balance</span><strong style="color:#4F46E5;">${formatInr(preview.availableAdvanceBalance)}</strong></div>
                  <div class="pg-profile-kv"><span>New Required Advance</span><strong>${formatInr(preview.requiredAdvanceBalance)}</strong></div>
                  <div class="pg-profile-kv"><span>Security Deposit Escrow</span><strong style="color:#7C3AED;">${formatInr(preview.securityDepositHeld)} (Untouched)</strong></div>
                </div>

                ${preview.settlementCase === 'higher' ? `
                  <div style="padding:12px;border-radius:12px;background:#FFFBEB;border:1px solid #FDE68A;">
                    <div style="font-weight:800;font-size:0.88rem;color:#92400E;">Case A: Net Additional Payable (${formatInr(preview.additionalAdvanceRequired)})</div>
                    ${preview.additionalAdvanceRequired === 0 ? `
                      <div style="font-size:0.82rem;color:#065F46;margin-top:4px;">Available advance (${formatInr(preview.availableAdvanceBalance)}) covers the transfer requirement.</div>
                    ` : `
                      <div style="font-size:0.79rem;color:#78350F;margin:4px 0 10px;">
                        ${preview.advanceShortfall > 0 ? `Advance Gap: <strong>${formatInr(preview.advanceShortfall)}</strong>` : ''}
                        ${preview.advanceShortfall > 0 && preview.currentMonthProrationCharge > 0 ? ' + ' : ''}
                        ${preview.currentMonthProrationCharge > 0 ? `Current Month Pro-Rata Adj: <strong>${formatInr(preview.currentMonthProrationCharge)}</strong>` : ''}
                      </div>
                      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
                        <div>
                          <label class="form-label" style="font-size:0.74rem;">Collect Now (₹)</label>
                          <input type="number" id="pgTransferCollectInput" class="form-control" min="0" max="${preview.additionalAdvanceRequired}" value="${esc(ui.additionalAdvanceCollected)}" ${ui.allowDeferredAdvance ? 'disabled' : ''} oninput="updatePgTransferField('additionalAdvanceCollected', this.value, false)">
                        </div>
                        <div>
                          <label class="form-label" style="font-size:0.74rem;">Payment Method</label>
                          <select id="pgTransferPayMethodSelect" class="form-control" onchange="updatePgTransferField('paymentMethod', this.value, true)">
                            ${['UPI', 'Cash', 'Bank Transfer', 'Other'].map(m => `<option value="${m}" ${ui.paymentMethod === m ? 'selected' : ''}>${m}</option>`).join('')}
                          </select>
                        </div>
                      </div>
                      ${methodNeedsRef && !ui.allowDeferredAdvance ? `
                        <div style="margin-bottom:8px;">
                          <label class="form-label" style="font-size:0.74rem;">${ui.paymentMethod === 'Bank Transfer' ? 'Transaction Reference (Optional)' : 'Transaction ID / UTR'}${refReqStar}</label>
                          <input type="text" id="pgTransferTxnRefInput" class="form-control" placeholder="${ui.paymentMethod === 'UPI' ? 'Enter mandatory UPI UTR' : 'Optional reference'}" value="${esc(ui.transactionReference)}" oninput="updatePgTransferField('transactionReference', this.value, false)">
                        </div>
                      ` : ''}
                      <label style="display:flex;align-items:center;gap:6px;font-size:0.78rem;color:#78350F;cursor:pointer;">
                        <input type="checkbox" ${ui.allowDeferredAdvance ? 'checked' : ''} onchange="updatePgTransferField('allowDeferredAdvance', this.checked, true)">
                        Defer collection (record ₹${preview.additionalAdvanceRequired.toLocaleString('en-IN')} as remaining advance due)
                      </label>
                    `}
                  </div>
                ` : (preview.settlementCase === 'lower' ? `
                  <div style="padding:12px;border-radius:12px;background:#ECFDF5;border:1px solid #A7F3D0;">
                    <div style="font-weight:800;font-size:0.88rem;color:#065F46;">Case B: Lower Rent — Excess Advance Credit (${formatInr(preview.excessAdvanceAmount)})</div>
                    ${preview.excessAdvanceAmount === 0 ? `
                      <div style="font-size:0.82rem;color:#334155;margin-top:4px;">No excess advance balance held in ledger. Transfer can proceed directly.</div>
                    ` : `
                      <div class="pg-transfer-choice-grid">
                        <button type="button" class="pg-transfer-choice-card ${ui.settlementChoice === 'next_bill_credit' ? 'selected' : ''}" onclick="updatePgTransferField('settlementChoice', 'next_bill_credit', true)">
                          <div style="font-weight:800;font-size:0.82rem;color:#1E1B4B;">1. Adjust in Next Bill</div>
                          <div style="font-size:0.73rem;color:#64748B;margin-top:2px;">Create ${formatInr(preview.excessAdvanceAmount)} single-use credit for ${esc(formatBillMonthLabel(preview.nextBillingMonth))}</div>
                        </button>
                        <button type="button" class="pg-transfer-choice-card ${ui.settlementChoice === 'refund' ? 'selected' : ''}" onclick="updatePgTransferField('settlementChoice', 'refund', true)">
                          <div style="font-weight:800;font-size:0.82rem;color:#065F46;">2. Refund to Tenant</div>
                          <div style="font-size:0.73rem;color:#64748B;margin-top:2px;">Record permanent advance refund &amp; reduce advance liability</div>
                        </button>
                      </div>
                      ${ui.settlementChoice === 'refund' ? `
                        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
                          <div>
                            <label class="form-label" style="font-size:0.74rem;">Refund Amount (₹)</label>
                            <input type="number" id="pgTransferRefundInput" class="form-control" min="1" max="${preview.excessAdvanceAmount}" value="${esc(ui.refundAmount)}" oninput="updatePgTransferField('refundAmount', this.value, false)">
                          </div>
                          <div>
                            <label class="form-label" style="font-size:0.74rem;">Refund Method</label>
                            <select id="pgTransferRefundMethodSelect" class="form-control" onchange="updatePgTransferField('paymentMethod', this.value, true)">
                              ${['UPI', 'Cash', 'Bank Transfer', 'Other'].map(m => `<option value="${m}" ${ui.paymentMethod === m ? 'selected' : ''}>${m}</option>`).join('')}
                            </select>
                          </div>
                        </div>
                        ${methodNeedsRef ? `
                          <div>
                            <label class="form-label" style="font-size:0.74rem;">Refund Reference / UTR${refReqStar}</label>
                            <input type="text" id="pgTransferTxnRefInput" class="form-control" placeholder="${ui.paymentMethod === 'UPI' ? 'Enter mandatory UPI UTR' : 'Optional reference'}" value="${esc(ui.transactionReference)}" oninput="updatePgTransferField('transactionReference', this.value, false)">
                          </div>
                        ` : ''}
                      ` : ''}
                    `}
                  </div>
                ` : `
                  <div style="padding:12px;border-radius:12px;background:#F8FAFC;border:1px solid #CBD5E1;">
                    <div style="font-weight:800;font-size:0.86rem;color:#0F172A;">Case C: Same Monthly Rent (${formatInr(preview.newMonthlyRent)})</div>
                    <div style="font-size:0.8rem;color:#475569;margin-top:4px;">No rent-difference adjustment required. Existing advance (${formatInr(preview.existingAdvanceBalance)}) and security deposit (${formatInr(preview.securityDepositHeld)}) are preserved cleanly.</div>
                  </div>
                `)}

                <div id="pgTransferValidationBanner" class="pg-alert-banner pg-alert-error" style="margin-top:12px;display:${valError ? 'block' : 'none'};font-size:0.8rem;">${esc(valError || '')}</div>

                ${!ui.reviewMode ? `
                  <div style="margin-top:14px;display:flex;justify-content:flex-end;">
                    <button type="button" id="pgTransferActionBtn" class="pg-btn pg-btn-primary" ${valError || ui.isSubmitting ? 'disabled' : ''} onclick="togglePgTransferReview(true)">
                      Review &amp; Confirm Transfer →
                    </button>
                  </div>
                ` : `
                  <div style="margin-top:14px;padding:12px 14px;border-radius:12px;background:#EEF2FF;border:1.5px solid #4F46E5;">
                    <div style="font-weight:800;font-size:0.88rem;color:#1E1B4B;margin-bottom:6px;">Final Transfer Confirmation</div>
                    <ul style="margin:0 0 10px 16px;font-size:0.8rem;color:#312E81;line-height:1.5;">
                      <li>${esc(preview.tenant.name)}: <strong>Rm ${esc(preview.tenant.roomNumber)} ${esc(preview.tenant.bedNumber)}</strong> becomes Vacant; <strong>${esc(preview.toPg.name)} Rm ${esc(preview.toRoom.roomNumber)} ${esc(preview.toBed.bedNumber)}</strong> becomes Occupied immediately.</li>
                      <li>New rate ${formatInr(preview.newMonthlyRent)}/mo (${esc(preview.newFoodPreference)}) takes effect on <strong>${esc(preview.transferDate)}</strong> (${preview.proration.newDays}/${preview.proration.totalDaysInMonth} days pro-rated; historical bills remain untouched).</li>
                      <li>Security Deposit escrow (${formatInr(preview.securityDepositHeld)}) remains preserved untouched.</li>
                    </ul>
                    <div style="display:flex;gap:8px;justify-content:flex-end;">
                      <button type="button" class="pg-btn pg-btn-secondary" onclick="togglePgTransferReview(false)">Edit Details</button>
                      <button type="button" id="pgTransferFinalConfirmBtn" class="pg-btn pg-btn-primary" onclick="confirmExecutePgBedTransfer()">Confirm &amp; Execute Transfer</button>
                    </div>
                  </div>
                `}
              </div>
            `}
          </div>
        </div>
      `}
    `;
  }

  // Close header business dropdown when clicking outside
  document.addEventListener('click', function (e) {
    const wrap = document.getElementById('pgBusinessSwitcherWrap');
    if (wrap && !wrap.contains(e.target)) {
      window.togglePgHeaderDropdown(false);
    }
  });
})();
