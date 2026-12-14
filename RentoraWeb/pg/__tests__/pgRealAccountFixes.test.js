const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const vm = require('node:vm');

const webRoot = path.resolve(__dirname, '..', '..');
const repoRoot = path.resolve(webRoot, '..');

function loadPgService(options = {}) {
  const win = {
    location: { hash: '#pg/tenants' },
    __rentoraState: {
      isDemoMode: options.isDemoMode !== undefined ? options.isDemoMode : true,
      currentUser: options.currentUser || { uid: 'owner-real-1', email: 'owner@rentora.in' }
    },
    renderPgDashboard: () => {},
    showRentoraToast: () => {},
    localStorage: {
      _m: new Map(),
      getItem(k) { return this._m.has(k) ? this._m.get(k) : null; },
      setItem(k, v) { this._m.set(k, String(v)); }
    }
  };
  if (options.functionsOverride) {
    win.__rentoraPgFunctionsOverride = options.functionsOverride;
  }
  win.window = win;
  const ctx = vm.createContext(win);
  ctx.console = console;
  vm.runInContext(fs.readFileSync(path.join(webRoot, 'pg', 'pg-service.js'), 'utf8'), ctx);
  return { svc: win.RentoraPGService, win };
}

function loadPgServiceWithDashboard(options = {}) {
  const { svc, win } = loadPgService(options);
  const elements = new Map();
  const makeEl = (id) => ({
    id,
    innerHTML: '',
    textContent: '',
    value: '',
    disabled: false,
    checked: false,
    dataset: {},
    style: {},
    options: [],
    classList: { add() {}, remove() {}, contains() { return false; } },
    addEventListener() {},
    remove() { elements.delete(id); }
  });
  const container = makeEl('pgTenantsWorkspace');
  elements.set('pgTenantsWorkspace', container);
  const roomsContainer = makeEl('pgRoomsWorkspace');
  elements.set('pgRoomsWorkspace', roomsContainer);

  win.document = {
    getElementById(id) { return elements.get(id) || null; },
    createElement(tag) { return makeEl(`dyn_${tag}_${Math.random().toString(36).slice(2, 6)}`); },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener() {},
    body: {
      appendChild(node) {
        if (node && node.id) elements.set(node.id, node);
      }
    }
  };
  win.openModal = () => {};
  win.closeModal = () => {};
  win.getOwnerBusinessConfig = () => ({ businessTypes: ['pg'], defaultBusiness: 'pg' });
  win.getCurrentUser = () => win.__rentoraState.currentUser;
  win.navigatePgRoute = (r) => { svc.state.activeRoute = r; };

  const ctx = vm.createContext(win);
  ctx.console = console;
  vm.runInContext(fs.readFileSync(path.join(webRoot, 'pg', 'pg-dashboard.js'), 'utf8'), ctx);
  return { svc, win, elements, container, roomsContainer };
}

function loadCloudFunctionsWithMockAdmin() {
  const store = {
    pg_tenants: new Map(),
    users: new Map(),
    pg_temp_credentials: new Map(),
    tenants: new Map()
  };
  const authUsers = new Map();
  const revokedTokensFor = [];
  const sentNotifications = [];

  class HttpsError extends Error {
    constructor(code, message) {
      super(message);
      this.code = code;
    }
  }

  function makeDocRef(colName, docId) {
    return {
      id: docId,
      async get() {
        const col = store[colName] || new Map();
        const data = col.get(docId);
        return {
          id: docId,
          exists: data !== undefined,
          data: () => (data ? { ...data } : undefined)
        };
      },
      async set(payload, opts = {}) {
        if (!store[colName]) store[colName] = new Map();
        const prev = store[colName].get(docId) || {};
        const next = opts.merge ? { ...prev, ...payload } : { ...payload };
        store[colName].set(docId, cleanSentinels(next));
      },
      async update(payload) {
        if (!store[colName]) store[colName] = new Map();
        const prev = store[colName].get(docId);
        if (!prev) throw new Error(`Doc ${colName}/${docId} does not exist`);
        store[colName].set(docId, cleanSentinels({ ...prev, ...payload }));
      },
      async delete() {
        if (store[colName]) store[colName].delete(docId);
      }
    };
  }

  function cleanSentinels(obj) {
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v && v.__sentinel === 'DELETE') continue;
      if (v && v.__sentinel === 'SERVER_TIMESTAMP') {
        out[k] = '2026-12-10T12:00:00Z';
        continue;
      }
      out[k] = v;
    }
    return out;
  }

  const fakeAdmin = {
    apps: [{ name: 'mock' }],
    initializeApp() {},
    firestore: Object.assign(
      () => ({
        batch() {
          const ops = [];
          return {
            set(ref, payload, opts) { ops.push(() => ref.set(payload, opts)); },
            update(ref, payload) { ops.push(() => ref.update(payload)); },
            delete(ref) { ops.push(() => ref.delete()); },
            async commit() { for (const op of ops) await op(); }
          };
        },
        collection(colName) {
          return {
            doc(docId) {
              return makeDocRef(colName, docId);
            },
            where(field, _op, val) {
              return {
                limit(n) {
                  return {
                    async get() {
                      const col = store[colName] || new Map();
                      const docs = [];
                      for (const [id, data] of col.entries()) {
                        if (data[field] === val) {
                          docs.push({ id, exists: true, ref: makeDocRef(colName, id), data: () => ({ ...data }) });
                        }
                        if (docs.length >= n) break;
                      }
                      return { empty: docs.length === 0, docs };
                    }
                  };
                },
                async get() {
                  const col = store[colName] || new Map();
                  const docs = [];
                  for (const [id, data] of col.entries()) {
                    if (data[field] === val) {
                      docs.push({ id, exists: true, ref: makeDocRef(colName, id), data: () => ({ ...data }) });
                    }
                  }
                  return { empty: docs.length === 0, docs };
                }
              };
            }
          };
        }
      }),
      {
        FieldValue: {
          serverTimestamp: () => ({ __sentinel: 'SERVER_TIMESTAMP' }),
          delete: () => ({ __sentinel: 'DELETE' })
        }
      }
    ),
    auth: () => ({
      async updateUser(uid, patch) {
        const u = authUsers.get(uid) || { uid };
        authUsers.set(uid, { ...u, ...patch });
      },
      async revokeRefreshTokens(uid) {
        revokedTokensFor.push(uid);
      }
    }),
    messaging: () => ({
      async sendEachForMulticast(msg) {
        sentNotifications.push(msg);
        return { successCount: 0, failureCount: 0, responses: [] };
      }
    })
  };

  const fakeFunctions = {
    https: {
      HttpsError,
      onCall: (handler) => ({ run: handler })
    },
    firestore: {
      document: (_path) => ({
        onCreate: (fn) => ({ run: fn }),
        onUpdate: (fn) => ({ run: fn }),
        onDelete: (fn) => ({ run: fn })
      })
    }
  };

  const origLoad = Module._load;
  const fnPath = path.join(repoRoot, 'RentoraTenant', 'functions', 'index.js');
  delete require.cache[fnPath];
  Module._load = function (request, parent, isMain) {
    if (request === 'firebase-admin') return fakeAdmin;
    if (request === 'firebase-functions') return fakeFunctions;
    return origLoad.apply(this, arguments);
  };
  let exportsObj;
  try {
    exportsObj = require(fnPath);
  } finally {
    Module._load = origLoad;
  }

  return { exportsObj, store, authUsers, revokedTokensFor };
}

(async () => {
  console.log('Running Rentora PG Real-Account Fixes Tests (Issues 1, 2, 3 & Security)...\n');

  // =========================================================================
  // TEST 1 & 2 & 3: Duplicate Room 101 Detection, Safe Merge & Floor Uniqueness
  // =========================================================================
  {
    const { svc } = loadPgService();
    const pg = await svc.createPgProperty({
      name: 'Ram PG',
      address: 'Jaipur',
      pgType: 'Boys',
      totalFloors: 3,
      totalRooms: 10,
      foodAvailability: 'Both',
      sharingConfigurations: [
        { id: 'single', name: 'Single Sharing', bedCount: 1, withFoodRent: 9000, withoutFoodRent: 7500 },
        { id: 'double', name: 'Double Sharing', bedCount: 2, withFoodRent: 5500, withoutFoodRent: 4500 }
      ]
    });
    svc.switchActivePgProperty(pg.id);

    // Same room number allowed on DIFFERENT floors (1st Floor vs 2nd Floor)
    const r101Floor1 = await svc.createPgRoomWithBeds({
      roomNumber: '101', floor: '1st Floor', sharingType: 'Single', defaultBedRent: 9000
    });
    const r101Floor2 = await svc.createPgRoomWithBeds({
      roomNumber: '101', floor: '2nd Floor', sharingType: 'Double', defaultBedRent: 5500
    });
    assert.equal(r101Floor1.room.floor, '1st Floor');
    assert.equal(r101Floor2.room.floor, '2nd Floor');

    // Duplicate room number within SAME PG + SAME floor blocked (create and edit)
    await assert.rejects(
      () => svc.createPgRoomWithBeds({
        roomNumber: '101', floor: '1st Floor', sharingType: 'Double', defaultBedRent: 5500
      }),
      /already exists on 1st Floor/
    );
    await assert.rejects(
      () => svc.updatePgRoomAndSyncBeds(r101Floor2.room.id, { floor: '1st Floor', roomNumber: '101' }),
      /already exists on 1st Floor/
    );

    // Inject genuine legacy Firestore duplicate Room 101 on 1st Floor (₹9000 vs ₹5500)
    // Scenario: Legacy dup A (₹9000) has empty bed; legacy dup B (₹5500) ALSO has an occupied bed + bill + payment
    const canonLegitId = r101Floor1.room.id;
    const dupRoomId = 'pgr-dup-101-leg';
    const dupBedId1 = 'pgb-dup-101-occ';
    const dupBedId2 = 'pgb-dup-101-vac';
    svc.state.pgRooms.push({
      id: dupRoomId,
      ownerId: 'owner-real-1',
      pgId: pg.id,
      roomNumber: '101',
      floor: '1st Floor',
      sharingType: 'Double',
      totalBeds: 2,
      defaultBedRent: 5500,
      status: 'active',
      createdAt: '2026-10-01T10:00:00Z'
    });
    svc.state.pgBeds.push(
      {
        id: dupBedId1, ownerId: 'owner-real-1', pgId: pg.id, roomId: dupRoomId,
        roomNumber: '101', floor: '1st Floor', bedNumber: 'Bed 1', monthlyRent: 5500,
        status: 'occupied', currentTenantId: 'pgt-dup-tenant', currentTenantName: 'Deepak Sharma'
      },
      {
        id: dupBedId2, ownerId: 'owner-real-1', pgId: pg.id, roomId: dupRoomId,
        roomNumber: '101', floor: '1st Floor', bedNumber: 'Bed 2', monthlyRent: 5500,
        status: 'vacant', currentTenantId: null, currentTenantName: null
      }
    );
    svc.state.pgTenants.push({
      id: 'pgt-dup-tenant', ownerId: 'owner-real-1', pgId: pg.id, roomId: dupRoomId, bedId: dupBedId1,
      name: 'Deepak Sharma', mobile: '9876501234', mobileNumber: '9876501234', status: 'active',
      applicableMonthlyRent: 5500, monthlyRent: 5500
    });
    svc.state.pgBills.push({
      id: 'pgb-dup-bill', ownerId: 'owner-real-1', pgId: pg.id, pgTenantId: 'pgt-dup-tenant',
      roomId: dupRoomId, bedId: dupBedId1, billingMonth: '2026-12', currentRent: 5500, totalPayable: 5500, paidAmount: 5500
    });
    svc.state.pgPayments.push({
      id: 'pgpay-dup-1', ownerId: 'owner-real-1', pgId: pg.id, pgTenantId: 'pgt-dup-tenant',
      roomId: dupRoomId, bedId: dupBedId1, amount: 5500, paymentCategory: 'monthly_rent', paymentDate: '2026-12-02'
    });

    const detected = svc.detectDuplicatePgRooms(pg.id);
    assert.equal(detected.length, 1);
    assert.equal(detected[0].roomNumber, '101');
    assert.equal(detected[0].floor, '1st Floor');
    // Recommended canonical should be dupRoomId because it has the occupied tenant/bill/payment!
    assert.equal(detected[0].canonical.room.id, dupRoomId);

    // Safe merge choosing canonLegitId explicitly verifies migrating occupied bed & tenant & bill & payment!
    const mergeRes = await svc.mergeDuplicatePgRooms(pg.id, { canonicalRoomId: canonLegitId });
    assert.equal(mergeRes.mergedGroups, 1);
    assert.equal(mergeRes.removedRoomIds.length, 1);
    assert.equal(mergeRes.removedRoomIds[0], dupRoomId);
    assert.equal(svc.detectDuplicatePgRooms(pg.id).length, 0);

    // Verify occupied bed, tenant, bill, payment were preserved and repointed cleanly without rent loss
    const preservedTenant = svc.state.pgTenants.find(t => t.id === 'pgt-dup-tenant');
    assert.equal(preservedTenant.roomId, canonLegitId);
    assert.equal(preservedTenant.applicableMonthlyRent, 5500);
    const preservedBed = svc.state.pgBeds.find(b => b.id === dupBedId1);
    assert.equal(preservedBed.roomId, canonLegitId);
    assert.equal(preservedBed.status, 'occupied');
    assert.equal(preservedBed.monthlyRent, 5500);
    const preservedBill = svc.state.pgBills.find(b => b.id === 'pgb-dup-bill');
    assert.equal(preservedBill.roomId, canonLegitId);
    const preservedPay = svc.state.pgPayments.find(p => p.id === 'pgpay-dup-1');
    assert.equal(preservedPay.roomId, canonLegitId);

    const dashStats = svc.computePgDashboardStats(pg.id);
    assert.equal(dashStats.totalRooms, 2); // 101 (1st Floor) + 101 (2nd Floor)
    assert.equal(dashStats.occupiedBeds, 1);
    console.log('PASS [RA-1]: Duplicate Room 101 detected, safely merged without losing occupied bed/tenant/bill/payment, and same room allowed on different floors.');
  }

  // =========================================================================
  // TEST 4, 5, 6, 7: Tenant Info Sync (Existing Sparse + New Tenant) + Owner Isolation
  // =========================================================================
  {
    const { svc, win, container } = loadPgServiceWithDashboard({
      isDemoMode: false,
      currentUser: { uid: 'owner-A', email: 'ownera@rentora.in' }
    });

    svc.state.pgProperties.push({
      id: 'pg-a1', ownerId: 'owner-A', name: 'Sai Krupa PG', address: 'Pune',
      electricityBillType: 'metered', electricityRatePerUnit: 9,
      sharingConfigurations: [{ id: 'single', name: 'Single', bedCount: 1, withFoodRent: 9000, withoutFoodRent: 7500 }]
    });
    svc.state.pgRooms.push({
      id: 'room-a1', ownerId: 'owner-A', pgId: 'pg-a1', roomNumber: '105', floor: '2nd Floor', sharingType: 'Single', totalBeds: 1, defaultBedRent: 9000, status: 'active'
    });
    svc.state.pgBeds.push({
      id: 'bed-a1', ownerId: 'owner-A', pgId: 'pg-a1', roomId: 'room-a1', roomNumber: '105', floor: '2nd Floor', bedNumber: 'Bed 1', monthlyRent: 9000, status: 'occupied', currentTenantId: 'pgt-sparse', currentTenantName: 'Suresh Nair'
    });

    // Existing sparse PG tenant missing email/gender/occupation/address/idProof/electricity/deposit details in pg_tenants,
    // which ARE present in Landlord `tenants` + `users/{uid}` + `bills` + `payments`!
    svc.state.pgTenants.push({
      id: 'pgt-sparse',
      ownerId: 'owner-A',
      pgId: 'pg-a1',
      roomId: 'room-a1',
      bedId: 'bed-a1',
      name: 'Suresh Nair',
      mobile: '9898981122',
      mobileNumber: '9898981122',
      roomNumber: '105',
      bedNumber: 'Bed 1',
      foodPreference: 'Without Food',
      applicableMonthlyRent: 7500,
      monthlyRent: 7500,
      advanceDueAmount: 7500,
      advancePaidAmount: 7500,
      tenantAuthUid: 'uid-suresh',
      authLoginId: '9898981122',
      loginStatus: 'active',
      accountStatus: 'reused_linked',
      isFirstLogin: false,
      status: 'active'
    });
    svc.state.linkedUsers.push({
      id: 'uid-suresh', uid: 'uid-suresh', ownerId: 'owner-A', phone: '9898981122',
      contactEmail: 'suresh.nair@gmail.com', tenantId: 'legacy-ten-1', isFirstLogin: false
    });
    svc.state.legacyTenants.push({
      id: 'legacy-ten-1', ownerId: 'owner-A', name: 'Suresh Nair', mobileNumber: '9898981122',
      gender: 'male', occupation: 'Private Job', emergencyContact: '9988776655',
      address: 'Kothrud, Pune 411038', idProofType: 'PAN Card', documentNumber: 'ABCDE1234F',
      electricityBillType: 'metered', electricityRatePerUnit: 9, initialMeterReading: 420,
      securityDeposit: 15000, moveInDate: '2026-08-01'
    });
    svc.state.pgBills.push({
      id: 'pgbill-s1', billNumber: 'PGB-202612-0010', ownerId: 'owner-A', pgId: 'pg-a1',
      pgTenantId: 'pgt-sparse', tenantName: 'Suresh Nair', billingMonth: '2026-12',
      currentRent: 7500, previousDue: 0, totalPayable: 7500, paidAmount: 5000, remainingAmount: 2500, paymentStatus: 'partial'
    });
    svc.state.pgPayments.push({
      id: 'pgpay-s1', ownerId: 'owner-A', pgId: 'pg-a1', pgTenantId: 'pgt-sparse',
      pgBillId: 'pgbill-s1', billNumber: 'PGB-202612-0010', paymentCategory: 'monthly_rent',
      amount: 5000, paymentDate: '2026-12-05', paymentMethod: 'UPI', transactionReference: 'UTR123456'
    });

    const hydrated = svc.getHydratedPgTenantProfile('pgt-sparse');
    assert.equal(hydrated.email, 'suresh.nair@gmail.com');
    assert.equal(hydrated.gender, 'male');
    assert.equal(hydrated.occupation, 'Private Job');
    assert.equal(hydrated.emergencyContact, '9988776655');
    assert.equal(hydrated.currentAddress, 'Kothrud, Pune 411038');
    assert.equal(hydrated.idProofType, 'PAN Card');
    assert.equal(hydrated.documentNumber, 'ABCDE1234F');
    assert.equal(hydrated.electricityPlan, 'Metered (₹9/unit, Initial Reading: 420)');
    assert.equal(hydrated.securityDepositAmount, 15000);
    assert.equal(hydrated.outstandingDues, 2500);
    assert.equal(hydrated.bills.length, 1);
    assert.equal(hydrated.payments.length, 1);

    // Owner isolation check: Owner B cannot access Owner A's tenant profile or ID Proof Number
    assert.throws(
      () => svc.getHydratedPgTenantProfile('pgt-sparse', { ownerId: 'owner-B' }),
      /Unauthorized/
    );

    // UI render check: Verify Tenant Profile HTML contains synced fields, Electricity Plan, Monthly Bills, Monthly Rent category, and masked password
    win.openPgTenantProfile('pgt-sparse');
    assert.ok(container.innerHTML.includes('suresh.nair@gmail.com'));
    assert.ok(container.innerHTML.includes('Private Job'));
    assert.ok(container.innerHTML.includes('9988776655'));
    assert.ok(container.innerHTML.includes('Kothrud, Pune 411038'));
    assert.ok(container.innerHTML.includes('ABCDE1234F'));
    assert.ok(container.innerHTML.includes('Metered (₹9/unit, Initial Reading: 420)'));
    assert.ok(container.innerHTML.includes('PGB-202612-0010'));
    assert.ok(container.innerHTML.includes('Monthly Rent'));
    assert.ok(container.innerHTML.includes('₹2,500'));
    assert.ok(container.innerHTML.includes('Password Permanently Masked (Active Account)'));
    console.log('PASS [RA-2]: Sparse existing tenant hydrated from linked Landlord/User docs, Electricity Plan & Bills/Dues resolved, and Cross-Owner access blocked.');
  }

  // =========================================================================
  // TEST 8, 9, 10: New Tenant Registration, Temp Pass Reveal/Copy Before 1st Login,
  // Permanent Masking After 1st Login, and Reset Password Lifecycle
  // =========================================================================
  {
    const { svc, win, container } = loadPgServiceWithDashboard({ isDemoMode: true });
    const pg = await svc.createPgProperty({
      name: 'Krishna PG',
      address: 'Noida',
      pgType: 'Boys',
      totalFloors: 2,
      totalRooms: 5,
      foodAvailability: 'Both',
      electricityBillType: 'fixed',
      electricityFixedAmount: 600,
      sharingConfigurations: [{ id: 'single', name: 'Single Sharing', bedCount: 1, withFoodRent: 8000, withoutFoodRent: 6500 }]
    });
    const rm = await svc.createPgRoomWithBeds({
      pgId: pg.id, roomNumber: '201', floor: '2nd Floor', sharingType: 'Single', defaultBedRent: 8000
    });

    const regRes = await svc.registerPgTenantWithAllocation({
      pgId: pg.id,
      roomId: rm.room.id,
      bedId: rm.beds[0].id,
      name: 'Rohan Kulkarni',
      mobile: '9876511223',
      email: 'rohan.k@gmail.com',
      gender: 'male',
      occupation: 'Student',
      emergencyContact: '9876500000',
      currentAddress: 'Sector 62, Noida',
      idProofType: 'Aadhaar Card',
      documentNumber: '123456789012',
      foodPreference: 'With Food',
      advanceDueAmount: 8000,
      advancePaidAmount: 8000,
      advanceMethod: 'UPI',
      advanceTxnRef: 'UTR90001122',
      securityDepositAmount: 8000,
      securityDepositPaidAmount: 8000,
      securityDepositMethod: 'Cash',
      createTenantLogin: true
    });

    const tId = regRes.tenant.id;
    const origUid = regRes.tenant.tenantAuthUid;
    const origTempPass = regRes.accountInfo.temporaryPassword;
    assert.ok(origTempPass && origTempPass.length >= 6);

    // Ensure NO plaintext password stored in pg_tenants!
    const storedTenantJson = JSON.stringify(svc.state.pgTenants.find(t => t.id === tId));
    assert.equal(storedTenantJson.includes(origTempPass), false);

    // Before first login: Owner CAN reveal temporary password & UI shows "First Login Pending"
    win.openPgTenantProfile(tId);
    assert.ok(container.innerHTML.includes('First Login Pending'));
    assert.ok(container.innerHTML.includes('Included in Monthly Rent') || container.innerHTML.includes('Fixed ₹600/mo'));
    assert.ok(container.innerHTML.includes('Monthly Bills &amp; Outstanding Dues'));
    assert.ok(container.innerHTML.includes('id="pgBtnRevealTempPass"'));
    assert.equal(container.innerHTML.includes(origTempPass), false, 'Masked by default until Reveal clicked');

    await win.handleRevealPgTempPassword(tId);
    assert.ok(container.innerHTML.includes(origTempPass), 'Temp password visible after Reveal');
    assert.ok(container.innerHTML.includes('id="pgBtnCopyTempCred"'));

    // Simulate Tenant completing first login -> Vault expires & password permanently masked!
    svc.completePgTenantFirstLoginDemo(tId);
    const afterFirstLoginReveal = await svc.revealPgTenantTempPassword(tId);
    assert.equal(afterFirstLoginReveal.available, false);
    assert.equal(afterFirstLoginReveal.reason, 'FIRST_LOGIN_COMPLETED');

    win.openPgTenantProfile(tId);
    assert.ok(container.innerHTML.includes('Password Permanently Masked (Active Account)'));
    assert.equal(container.innerHTML.includes('pgBtnRevealTempPass'), false);
    assert.equal(container.innerHTML.includes(origTempPass), false);
    assert.ok(container.innerHTML.includes('pgBtnResetTenantPassword'));

    // Simulate Tenant forgetting password -> Owner resets password cleanly
    await win.confirmPgResetTenantPassword(tId);
    const resetTenant = svc.state.pgTenants.find(t => t.id === tId);
    assert.equal(resetTenant.tenantAuthUid, origUid, 'Reused same tenantAuthUid without duplicate account');
    assert.equal(resetTenant.isFirstLogin, true);
    assert.equal(JSON.stringify(resetTenant).includes(origTempPass), false);

    const newReveal = await svc.revealPgTenantTempPassword(tId);
    assert.equal(newReveal.available, true);
    assert.notEqual(newReveal.temporaryPassword, origTempPass);
    assert.equal(JSON.stringify(resetTenant).includes(newReveal.temporaryPassword), false, 'New temp pass also not on pg_tenants');
    assert.ok(container.innerHTML.includes(newReveal.temporaryPassword));
    assert.ok(container.innerHTML.includes('First Login Pending'));

    console.log('PASS [RA-3]: Temp password lifecycle verified: masked by default, reveal/copy before 1st login, zero plaintext in pg_tenants, permanent mask after 1st login, and same-UID password reset.');
  }

  // =========================================================================
  // TEST 11: Real Cloud Functions Handler + AES-256-GCM Encrypted Vault + Trigger Tests
  // =========================================================================
  {
    const { exportsObj, store, authUsers, revokedTokensFor } = loadCloudFunctionsWithMockAdmin();
    store.pg_tenants.set('pgt-cf-1', {
      ownerId: 'owner-cf-1',
      name: 'Anita Verma',
      mobileNumber: '9811122334',
      tenantAuthUid: 'uid-cf-1',
      isFirstLogin: true
    });
    store.users.set('uid-cf-1', {
      uid: 'uid-cf-1',
      ownerId: 'owner-cf-1',
      isFirstLogin: true,
      pgTenantId: 'pgt-cf-1'
    });

    // Store encrypted credential
    const storeRes = await exportsObj.storePgTempCredential.run(
      { pgTenantId: 'pgt-cf-1', temporaryPassword: 'Rent@9911' },
      { auth: { uid: 'owner-cf-1' } }
    );
    assert.equal(storeRes.success, true);

    // Check raw Firestore vault doc does NOT store plaintext
    const rawVault = store.pg_temp_credentials.get('pgt-cf-1');
    assert.ok(rawVault && rawVault.ciphertext && rawVault.iv && rawVault.authTag);
    assert.equal(rawVault.algorithm, 'aes-256-gcm');
    assert.equal(JSON.stringify(rawVault).includes('Rent@9911'), false, 'Ciphertext must never contain plaintext');

    // Unauthorized owner rejected
    await assert.rejects(
      () => exportsObj.getPgTempCredential.run({ pgTenantId: 'pgt-cf-1' }, { auth: { uid: 'evil-owner' } }),
      (err) => err && err.code === 'permission-denied' && /Unauthorized/i.test(err.message)
    );

    // Authorized owner retrieves decrypted temp pass while isFirstLogin === true
    const getRes = await exportsObj.getPgTempCredential.run(
      { pgTenantId: 'pgt-cf-1' },
      { auth: { uid: 'owner-cf-1' } }
    );
    assert.equal(getRes.available, true);
    assert.equal(getRes.temporaryPassword, 'Rent@9911');

    // Firestore trigger when tenant completes first login deletes vault & syncs pg_tenants.isFirstLogin = false
    await exportsObj.onUserFirstLoginSync.run(
      {
        before: { data: () => ({ uid: 'uid-cf-1', isFirstLogin: true, ownerId: 'owner-cf-1' }) },
        after: { data: () => ({ uid: 'uid-cf-1', isFirstLogin: false, ownerId: 'owner-cf-1' }) }
      },
      { params: { userId: 'uid-cf-1' } }
    );
    assert.equal(store.pg_temp_credentials.has('pgt-cf-1'), false, 'Encrypted vault deleted immediately after 1st login');
    assert.equal(store.pg_tenants.get('pgt-cf-1').isFirstLogin, false);

    // After first login, getPgTempCredential refuses
    store.users.get('uid-cf-1').isFirstLogin = false;
    const blockedGet = await exportsObj.getPgTempCredential.run(
      { pgTenantId: 'pgt-cf-1' },
      { auth: { uid: 'owner-cf-1' } }
    );
    assert.equal(blockedGet.available, false);
    assert.equal(blockedGet.reason, 'already_activated');

    // Reset Password sets Firebase Auth password, revokes refresh tokens, writes encrypted vault, sets isFirstLogin=true, zero plaintext on pg_tenants/users
    const resetRes = await exportsObj.resetPgTenantPassword.run(
      { pgTenantId: 'pgt-cf-1' },
      { auth: { uid: 'owner-cf-1' } }
    );
    assert.equal(resetRes.success, true);
    assert.equal(resetRes.isFirstLogin, true);
    assert.ok(resetRes.temporaryPassword && resetRes.temporaryPassword.startsWith('Rent@'));
    assert.equal(authUsers.get('uid-cf-1').password, resetRes.temporaryPassword);
    assert.ok(revokedTokensFor.includes('uid-cf-1'));
    assert.equal(store.pg_tenants.get('pgt-cf-1').isFirstLogin, true);
    assert.equal(store.users.get('uid-cf-1').isFirstLogin, true);
    assert.equal(JSON.stringify(store.pg_tenants.get('pgt-cf-1')).includes(resetRes.temporaryPassword), false);
    assert.equal(JSON.stringify(store.pg_temp_credentials.get('pgt-cf-1')).includes(resetRes.temporaryPassword), false);

    const decryptedAfterReset = await exportsObj.getPgTempCredential.run(
      { pgTenantId: 'pgt-cf-1' },
      { auth: { uid: 'owner-cf-1' } }
    );
    assert.equal(decryptedAfterReset.available, true);
    assert.equal(decryptedAfterReset.temporaryPassword, resetRes.temporaryPassword);

    console.log('PASS [RA-4]: Cloud Functions AES-256-GCM vault, owner enforcement, token revocation, and auto-cleanup on 1st login verified.');
  }

  // =========================================================================
  // TEST 12: Firestore Rules Parity & Strict Client Denial for pg_temp_credentials
  // =========================================================================
  {
    const landlordRules = fs.readFileSync(path.join(repoRoot, 'Rentora Landload', 'firestore.rules'), 'utf8');
    const tenantRules = fs.readFileSync(path.join(repoRoot, 'RentoraTenant', 'firestore.rules'), 'utf8');
    const h1 = crypto.createHash('sha256').update(landlordRules).digest('hex');
    const h2 = crypto.createHash('sha256').update(tenantRules).digest('hex');
    assert.equal(h1, h2, 'Landlord and Tenant firestore.rules must remain identical');
    assert.ok(landlordRules.includes('match /pg_temp_credentials/{credId}'));
    assert.ok(landlordRules.includes('allow read, write: if false;'));
    console.log('PASS [RA-5]: Firestore rules parity (identical SHA-256) and strict deny on pg_temp_credentials verified.');
  }

  // =========================================================================
  // TEST 13: Firebase Functions SDK httpsCallable (us-central1) Integration
  // =========================================================================
  {
    let calledRegion = null;
    let calledName = null;
    const { svc, win } = loadPgService({
      isDemoMode: false,
      currentUser: { uid: 'owner-sdk-1', async getIdToken() { return 'tok-123'; } }
    });
    win.fbApp = {
      options: { projectId: 'rentora-31c64' },
      functions(region) {
        calledRegion = region;
        return {
          httpsCallable(fnName) {
            calledName = fnName;
            return async (payload) => {
              if (payload && payload.mode === 'not_found') {
                const err = new Error('NOT_FOUND');
                err.code = 'functions/not-found';
                throw err;
              }
              if (payload && payload.mode === 'internal_raw') {
                const err = new Error('internal');
                err.code = 'functions/internal';
                throw err;
              }
              return { data: { success: true, temporaryPassword: 'Rent@7788', isFirstLogin: true } };
            };
          }
        };
      }
    };

    const sdkRes = await svc.callPgCloudFunction('resetPgTenantPassword', { pgTenantId: 'pgt-1' });
    assert.equal(calledRegion, 'us-central1');
    assert.equal(calledName, 'resetPgTenantPassword');
    assert.equal(sdkRes.success, true);
    assert.equal(sdkRes.temporaryPassword, 'Rent@7788');

    await assert.rejects(
      () => svc.callPgCloudFunction('resetPgTenantPassword', { pgTenantId: 'pgt-1', mode: 'not_found' }),
      (e) => e && e.code === 'FUNCTIONS_UNAVAILABLE' && /us-central1/.test(e.message)
    );

    await assert.rejects(
      () => svc.callPgCloudFunction('resetPgTenantPassword', { pgTenantId: 'pgt-1', mode: 'internal_raw' }),
      (e) => e && e.code === 'FUNCTIONS_UNAVAILABLE' && /not deployed|Blaze/i.test(e.message) && e.message !== 'internal'
    );

    // Verify reused_linked account without vault never attempts to retrieve old password
    svc.state.pgTenants.push({
      id: 'pgt-reused-1',
      ownerId: 'owner-1',
      pgId: 'pg-1',
      name: 'Reused Tenant',
      mobileNumber: '9000011111',
      tenantAuthUid: 'uid-existing-900',
      accountStatus: 'reused_linked',
      loginStatus: 'active',
      isFirstLogin: true,
      hasTempCredentialVault: false,
      status: 'active'
    });
    const reusedReveal = await svc.revealPgTenantTempPassword('pgt-reused-1', { ownerId: 'owner-1' });
    assert.equal(reusedReveal.available, false);
    assert.equal(reusedReveal.reason, 'REUSED_ACCOUNT_NO_TEMP_CREDENTIAL');
    assert.equal(reusedReveal.temporaryPassword, null);

    console.log('PASS [RA-6]: Frontend official Firebase Functions SDK httpsCallable (us-central1), internal error mapping, and reused-account guard verified.');
  }

  console.log('\nALL RENTORA PG REAL-ACCOUNT FIXES TESTS PASSED!');
})();
