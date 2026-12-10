const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const webRoot = path.resolve(__dirname, '..', '..');
const repoRoot = path.resolve(webRoot, '..');

function createMockWindow() {
  const win = {
    __rentoraState: { isDemoMode: false, currentUser: null },
    renderPgDashboard: () => {},
    showRentoraToast: () => {},
    localStorage: {
      _map: new Map(),
      getItem(k) { return this._map.has(k) ? this._map.get(k) : null; },
      setItem(k, v) { this._map.set(k, String(v)); }
    }
  };
  win.window = win;
  win.localStorage = win.localStorage;
  return win;
}

function loadPgService(win) {
  const code = fs.readFileSync(path.join(webRoot, 'pg', 'pg-service.js'), 'utf8');
  const ctx = vm.createContext({
    window: win,
    localStorage: win.localStorage,
    console
  });
  vm.runInContext(code, ctx);
  return win.RentoraPGService;
}

function loadPgBillingPdf(win) {
  const code = fs.readFileSync(path.join(webRoot, 'pg', 'pg-billing-pdf.js'), 'utf8');
  const ctx = vm.createContext({
    window: win,
    document: {},
    console
  });
  vm.runInContext(code, ctx);
  return win.RentoraPGBillingPDF;
}

console.log('Running Rentora PG Phase 1 automated verification tests...\n');

// Test 1: Production state starts empty with zero hardcoded metrics
{
  const win = createMockWindow();
  const svc = loadPgService(win);
  const emptyStats = svc.computePgDashboardStats(null);
  assert.equal(emptyStats.totalRooms, 0);
  assert.equal(emptyStats.totalBeds, 0);
  assert.equal(emptyStats.occupiedBeds, 0);
  assert.equal(emptyStats.vacantBeds, 0);
  assert.equal(emptyStats.expectedMonthlyIncome, 0);
  assert.equal(emptyStats.occupancyPercent, 0);
  assert.equal(svc.computePgRoomOverview(null).length, 0);
  assert.equal(svc.getRecentPgTenants(null).length, 0);
  console.log('PASS [1]: Empty production state has 0 hardcoded statistics.');
}

// Test 2: Multiple PG creation, editing, switching & isolation
(async () => {
  const win = createMockWindow();
  win.__rentoraState.currentUser = { uid: 'owner-1', email: 'owner@test.com' };
  win.__rentoraState.isDemoMode = true; // Use in-memory mode for unit test without live Firestore network
  const svc = loadPgService(win);

  const pg1 = await svc.createPgProperty({
    name: 'Shree Krishna PG',
    address: 'Sector 22, Noida',
    pgType: 'Boys',
    totalFloors: 3,
    totalRooms: 12,
    foodAvailability: 'With Food'
  });
  const pg2 = await svc.createPgProperty({
    name: 'Ram PG',
    address: 'Malviya Nagar, Jaipur',
    pgType: 'Co-living',
    totalFloors: 2,
    totalRooms: 8,
    foodAvailability: 'Without Food'
  });

  assert.equal(svc.state.pgProperties.length, 2);
  assert.equal(svc.state.activePgProperty.id, pg2.id);

  // Add rooms/beds/tenants specifically to pg1 and pg2
  svc.state.pgRooms.push(
    { id: 'r1', ownerId: 'owner-1', pgId: pg1.id, roomNumber: '101', sharingType: 'Single', totalBeds: 1 },
    { id: 'r2', ownerId: 'owner-1', pgId: pg1.id, roomNumber: '102', sharingType: 'Double', totalBeds: 2 },
    { id: 'r3', ownerId: 'owner-1', pgId: pg1.id, roomNumber: '103', sharingType: 'Triple', totalBeds: 3 },
    { id: 'r4', ownerId: 'owner-1', pgId: pg1.id, roomNumber: '104', sharingType: 'Custom', customSharingCount: 4, totalBeds: 4 },
    { id: 'r5', ownerId: 'owner-1', pgId: pg2.id, roomNumber: '201', sharingType: 'Double', totalBeds: 2 }
  );

  svc.state.pgBeds.push(
    { id: 'b1', ownerId: 'owner-1', pgId: pg1.id, roomId: 'r1', bedNumber: 'Bed 1', status: 'occupied', monthlyRent: 7000 },
    { id: 'b2', ownerId: 'owner-1', pgId: pg1.id, roomId: 'r2', bedNumber: 'Bed 1', status: 'occupied', monthlyRent: 6500 },
    { id: 'b3', ownerId: 'owner-1', pgId: pg1.id, roomId: 'r2', bedNumber: 'Bed 2', status: 'vacant', monthlyRent: 6500 },
    { id: 'b4', ownerId: 'owner-1', pgId: pg1.id, roomId: 'r3', bedNumber: 'Bed 1', status: 'occupied', monthlyRent: 6000 },
    { id: 'b5', ownerId: 'owner-1', pgId: pg1.id, roomId: 'r3', bedNumber: 'Bed 2', status: 'vacant', monthlyRent: 6000 },
    { id: 'b6', ownerId: 'owner-1', pgId: pg1.id, roomId: 'r3', bedNumber: 'Bed 3', status: 'vacant', monthlyRent: 6000 },
    { id: 'b7', ownerId: 'owner-1', pgId: pg1.id, roomId: 'r4', bedNumber: 'Bed 1', status: 'vacant', monthlyRent: 5000 },
    { id: 'b8', ownerId: 'owner-1', pgId: pg1.id, roomId: 'r4', bedNumber: 'Bed 2', status: 'vacant', monthlyRent: 5000 },
    { id: 'b9', ownerId: 'owner-1', pgId: pg1.id, roomId: 'r4', bedNumber: 'Bed 3', status: 'vacant', monthlyRent: 5000 },
    { id: 'b10', ownerId: 'owner-1', pgId: pg1.id, roomId: 'r4', bedNumber: 'Bed 4', status: 'vacant', monthlyRent: 5000 },
    { id: 'b11', ownerId: 'owner-1', pgId: pg2.id, roomId: 'r5', bedNumber: 'Bed 1', status: 'occupied', monthlyRent: 8000 },
    { id: 'b12', ownerId: 'owner-1', pgId: pg2.id, roomId: 'r5', bedNumber: 'Bed 2', status: 'occupied', monthlyRent: 8000 }
  );

  svc.state.pgTenants.push(
    { id: 't1', ownerId: 'owner-1', pgId: pg1.id, roomId: 'r1', bedId: 'b1', name: 'Rahul Sharma', roomNumber: '101', bedNumber: 'Bed 1', paymentStatus: 'paid', monthlyRent: 7000, status: 'active' },
    { id: 't2', ownerId: 'owner-1', pgId: pg1.id, roomId: 'r2', bedId: 'b2', name: 'Priya Kumari', roomNumber: '102', bedNumber: 'Bed 1', paymentStatus: 'pending', monthlyRent: 6500, status: 'active' },
    { id: 't3', ownerId: 'owner-1', pgId: pg1.id, roomId: 'r3', bedId: 'b4', name: 'Aman Kumar', roomNumber: '103', bedNumber: 'Bed 1', paymentStatus: 'paid', monthlyRent: 6000, status: 'active' },
    { id: 't4', ownerId: 'owner-1', pgId: pg2.id, roomId: 'r5', bedId: 'b11', name: 'Nitin Joshi', roomNumber: '201', bedNumber: 'Bed 1', paymentStatus: 'paid', monthlyRent: 8000, status: 'active' }
  );

  svc.switchActivePgProperty(pg1.id);
  const s1 = svc.computePgDashboardStats();
  assert.equal(s1.totalRooms, 4);
  assert.equal(s1.totalBeds, 10);
  assert.equal(s1.occupiedBeds, 3);
  assert.equal(s1.vacantBeds, 7);
  assert.equal(s1.expectedMonthlyIncome, 19500);
  assert.equal(s1.occupancyPercent, 30);

  const overview1 = svc.computePgRoomOverview();
  assert.equal(overview1.length, 4);
  assert.equal(overview1[0].sharingType, 'Single');
  assert.equal(overview1[1].sharingType, 'Double');
  assert.equal(overview1[2].sharingType, 'Triple');
  assert.equal(overview1[3].sharingType, 'Custom (4)');

  const recent1 = svc.getRecentPgTenants();
  assert.equal(recent1.length, 3);
  assert.ok(recent1.every(t => t.pgId === pg1.id));

  // Switch to pg2 and verify strict isolation
  svc.switchActivePgProperty(pg2.id);
  const s2 = svc.computePgDashboardStats();
  assert.equal(s2.totalRooms, 1);
  assert.equal(s2.totalBeds, 2);
  assert.equal(s2.occupiedBeds, 2);
  assert.equal(s2.vacantBeds, 0);
  assert.equal(s2.occupancyPercent, 100);
  assert.equal(svc.getRecentPgTenants().length, 1);

  // Edit PG property
  const edited = await svc.updatePgProperty(pg1.id, {
    name: 'Shree Krishna Residency PG',
    address: 'Sector 22, Noida UP',
    pgType: 'Girls',
    totalFloors: 4,
    totalRooms: 16,
    foodAvailability: 'With Food'
  });
  assert.equal(edited.name, 'Shree Krishna Residency PG');
  assert.equal(edited.pgType, 'Girls');
  assert.equal(edited.totalFloors, 4);

  console.log('PASS [2]: Multi-PG CRUD, switching, sharing types & data isolation verified.');

  // Test 3: PDF HTML Builder
  const pdfMod = loadPgBillingPdf(win);
  const html = pdfMod.buildPgSummaryPdfHtml(edited, s1, overview1, recent1, { upiId: 'pg@upi' });
  assert.ok(html.includes('Shree Krishna Residency PG'));
  assert.ok(html.includes('Custom (4)'));
  assert.ok(html.includes('Rahul Sharma'));
  assert.ok(html.includes('pg@upi'));
  console.log('PASS [3]: PG Billing & PDF summary HTML builder verified.');

  // Test 4: Verify Security Rules contain all PG collections and preserve existing collections
  const landlordRules = fs.readFileSync(path.join(repoRoot, 'Rentora Landload', 'firestore.rules'), 'utf8');
  const tenantRules = fs.readFileSync(path.join(repoRoot, 'RentoraTenant', 'firestore.rules'), 'utf8');
  assert.equal(landlordRules, tenantRules, 'Landlord and Tenant firestore.rules must stay synchronized');

  for (const col of ['properties', 'units', 'tenants', 'bills', 'payments', 'settlements', 'notifications', 'settings', 'users']) {
    assert.ok(landlordRules.includes(`match /${col}/`), `Existing rule for ${col} must be preserved`);
  }
  for (const pgCol of ['pg_properties', 'pg_rooms', 'pg_beds', 'pg_tenants', 'pg_bills', 'pg_settings']) {
    assert.ok(landlordRules.includes(`match /${pgCol}/`), `PG security rule for ${pgCol} must exist`);
  }
  assert.ok(landlordRules.includes('belongsToOwnerPg('), 'PG child collections must verify PG ownership');
  assert.ok(landlordRules.includes('belongsToOwnerPgRoom('), 'PG beds must verify Room & PG ownership');
  console.log('PASS [4]: Firestore security rules verified for PG isolation and backward compatibility.');

  // Test 5: Verify index.html contains all 11 PG sidebar links and preserves Property Management panels
  const indexHtml = fs.readFileSync(path.join(webRoot, 'index.html'), 'utf8');
  for (const panelId of ['panel-overview', 'panel-properties', 'panel-units', 'panel-tenants', 'panel-bills', 'panel-settlements', 'panel-reports', 'panel-settings']) {
    assert.ok(indexHtml.includes(`id="${panelId}"`), `Property Management panel ${panelId} must remain intact`);
  }
  for (const pgPanelId of ['pg-panel-dashboard', 'pg-panel-add-property', 'pg-panel-rooms', 'pg-panel-tenants', 'pg-panel-bed-transfer', 'pg-panel-billing', 'pg-panel-reports', 'pg-panel-settings', 'pg-panel-profile', 'pg-panel-support']) {
    assert.ok(indexHtml.includes(`id="${pgPanelId}"`), `PG panel ${pgPanelId} must exist`);
  }
  console.log('PASS [5]: HTML structure verified for both Property Management and PG Management.');

  // Test 6: End-to-end integration of app.js + pg-service.js + pg-dashboard.js in simulated DOM
  {
    const elementIds = new Map();
    const makeEl = (id) => {
      if (elementIds.has(id)) return elementIds.get(id);
      const clsSet = new Set();
      const el = {
        id,
        value: '',
        textContent: '',
        innerHTML: '',
        checked: false,
        disabled: false,
        dataset: {},
        style: { display: '' },
        classList: {
          add: (...c) => c.forEach(x => clsSet.add(x)),
          remove: (...c) => c.forEach(x => clsSet.delete(x)),
          toggle: (c, f) => { const on = f !== undefined ? f : !clsSet.has(c); if (on) clsSet.add(c); else clsSet.delete(c); },
          contains: (c) => clsSet.has(c)
        },
        addEventListener: () => {},
        appendChild: () => {},
        querySelector: () => null,
        querySelectorAll: () => [],
        setAttribute: () => {},
        reset: () => {},
        remove: () => {},
        contains: () => false
      };
      elementIds.set(id, el);
      return el;
    };

    // Pre-register every id present in index.html
    for (const m of indexHtml.matchAll(/id="([^"]+)"/g)) {
      makeEl(m[1]);
    }
    const pgPanelEls = ['dashboard', 'add-property', 'rooms', 'tenants', 'bed-transfer', 'billing', 'reports', 'settings', 'profile', 'support'].map(k => makeEl(`pg-panel-${k}`));
    const pgSubmenuEls = ['dashboard', 'add-property', 'rooms', 'tenants', 'bed-transfer', 'billing', 'reports', 'settings'].map(k => {
      const e = makeEl(`sub-${k}`);
      e.dataset.pgRoute = k;
      return e;
    });

    const mockDoc = {
      readyState: 'complete',
      documentElement: { setAttribute: () => {} },
      body: { classList: { add: () => {}, remove: () => {} } },
      getElementById: (id) => elementIds.get(id) || null,
      querySelectorAll: (sel) => {
        if (sel === '#pgDashboardView .pg-panel') return pgPanelEls;
        if (sel === '#pgDashboardView .pg-submenu-item') return pgSubmenuEls;
        return [];
      },
      querySelector: () => null,
      createElement: () => makeEl('_tmp_' + Math.random()),
      addEventListener: () => {}
    };

    const domWin = {
      document: mockDoc,
      location: { hash: '', protocol: 'http:' },
      history: { replaceState: (_s, _t, h) => { domWin.location.hash = h; } },
      scrollTo: () => {},
      addEventListener: () => {},
      console,
      setTimeout,
      clearTimeout,
      localStorage: {
        _m: new Map(),
        getItem(k) { return this._m.has(k) ? this._m.get(k) : null; },
        setItem(k, v) { this._m.set(k, String(v)); }
      }
    };
    domWin.window = domWin;

    const ctx = vm.createContext(domWin);

    vm.runInContext(fs.readFileSync(path.join(webRoot, 'assets', 'js', 'app.js'), 'utf8'), ctx);
    vm.runInContext(fs.readFileSync(path.join(webRoot, 'pg', 'pg-service.js'), 'utf8'), ctx);
    vm.runInContext(fs.readFileSync(path.join(webRoot, 'pg', 'pg-billing-pdf.js'), 'utf8'), ctx);
    vm.runInContext(fs.readFileSync(path.join(webRoot, 'pg', 'pg-dashboard.js'), 'utf8'), ctx);

    // 1. Enter Demo Mode (opens Property Management by default)
    domWin.enterDemoMode();
    assert.equal(domWin.state.activeBusiness, 'property');
    assert.equal(makeEl('dashboardView').style.display, 'block');
    assert.equal(makeEl('pgDashboardView').style.display, 'none');
    assert.equal(makeEl('statTotalProperties').textContent, 1);

    // 2. Switch Business -> PG Management
    await domWin.switchOwnerBusiness('pg');
    assert.equal(domWin.state.activeBusiness, 'pg');
    assert.equal(domWin.location.hash, '#pg/dashboard');
    assert.equal(makeEl('dashboardView').style.display, 'none');
    assert.equal(makeEl('pgDashboardView').style.display, 'block');
    assert.equal(makeEl('pgHeaderCurrentBusinessName').textContent, 'Shree Krishna PG');
    assert.equal(makeEl('pgStatTotalRooms').textContent, 4);
    assert.equal(makeEl('pgStatTotalBeds').textContent, 10);
    assert.equal(makeEl('pgStatOccupiedBeds').textContent, 5);
    assert.equal(makeEl('pgStatVacantBeds').textContent, 5);
    assert.equal(makeEl('pgDonutPercent').textContent, '50%');

    // 3. Switch PG Property -> Ram PG
    domWin.handleSelectPgFromHeader('pg-demo-ram');
    assert.equal(makeEl('pgHeaderCurrentBusinessName').textContent, 'Ram PG');
    assert.equal(makeEl('pgStatTotalRooms').textContent, 2);
    assert.equal(makeEl('pgStatTotalBeds').textContent, 5);
    assert.equal(makeEl('pgStatOccupiedBeds').textContent, 2);
    assert.equal(makeEl('pgStatVacantBeds').textContent, 3);
    assert.equal(makeEl('pgDonutPercent').textContent, '40%');

    // 4. Navigate through PG routes
    for (const r of ['add-property', 'rooms', 'tenants', 'bed-transfer', 'billing', 'reports', 'settings', 'profile', 'support', 'dashboard']) {
      domWin.navigatePgRoute(r);
      assert.equal(domWin.location.hash, `#pg/${r}`);
      assert.ok(makeEl(`pg-panel-${r}`).classList.contains('active'));
    }

    // 5. Switch Business back -> Property Management (verifying Property Management preserved)
    await domWin.switchOwnerBusiness('property');
    assert.equal(domWin.state.activeBusiness, 'property');
    assert.equal(makeEl('dashboardView').style.display, 'block');
    assert.equal(makeEl('pgDashboardView').style.display, 'none');
    assert.equal(makeEl('statTotalProperties').textContent, 1);

    // 6. Sign Out clears all data
    await domWin.handleSignOut();
    assert.equal(domWin.state.currentUser, null);
    assert.equal(domWin.RentoraPGService.state.pgProperties.length, 0);
    assert.equal(makeEl('landingView').style.display, 'block');

    console.log('PASS [6]: Full DOM integration (Demo Mode, Business Switching, Multi-PG, All Routes, Sign Out) verified.');
  }

  console.log('\nALL PG PHASE 1 UNIT & CONTRACT TESTS PASSED!');
})();
