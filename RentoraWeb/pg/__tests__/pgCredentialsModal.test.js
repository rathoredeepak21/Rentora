const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const webRoot = path.resolve(__dirname, '..', '..');

function loadEnv(options = {}) {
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
    select() {},
    remove() { elements.delete(id); }
  });
  const modalBody = makeEl('modalPgTenantCredentialsBody');
  elements.set('modalPgTenantCredentialsBody', modalBody);
  const tenantsWs = makeEl('pgTenantsWorkspace');
  elements.set('pgTenantsWorkspace', tenantsWs);

  const copiedItems = [];
  const toasts = [];

  const win = {
    location: { hash: '#pg/tenants' },
    __rentoraState: {
      isDemoMode: options.isDemoMode !== undefined ? options.isDemoMode : true,
      currentUser: options.currentUser || { uid: 'owner-cred-1', email: 'cred@rentora.in' }
    },
    renderPgDashboard: () => {},
    showRentoraToast: (msg, type) => { toasts.push({ msg, type }); },
    openModal: () => {},
    closeModal: () => {},
    getOwnerBusinessConfig: () => ({ businessTypes: ['pg'], defaultBusiness: 'pg' }),
    getCurrentUser: () => win.__rentoraState.currentUser,
    navigator: {
      clipboard: {
        async writeText(txt) { copiedItems.push(txt); }
      }
    },
    localStorage: {
      _m: new Map(),
      getItem(k) { return this._m.has(k) ? this._m.get(k) : null; },
      setItem(k, v) { this._m.set(k, String(v)); }
    },
    document: {
      getElementById(id) { return elements.get(id) || null; },
      createElement(tag) { return makeEl(`dyn_${tag}`); },
      querySelector() { return null; },
      querySelectorAll() { return []; },
      addEventListener() {},
      body: { appendChild() {} }
    }
  };
  win.window = win;
  const ctx = vm.createContext(win);
  ctx.console = console;
  vm.runInContext(fs.readFileSync(path.join(webRoot, 'pg', 'pg-service.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(webRoot, 'pg', 'pg-dashboard.js'), 'utf8'), ctx);
  return { svc: win.RentoraPGService, win, modalBody, copiedItems, toasts };
}

function extractAttr(html, btnId, attrName) {
  const re = new RegExp(`id="${btnId}"[^>]*${attrName}="([^"]*)"`, 'i');
  const m = html.match(re);
  if (!m) return null;
  return m[1]
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

(async () => {
  console.log('Running Rentora PG Credentials Modal & Copy Options Tests (8 Cases)...\n');

  // Cases 1, 2, 3, 4, 5, 7: New Account + Copy Buttons + Copy All + Reused Account + Duplicate Prevention
  {
    const { svc, win, modalBody, copiedItems } = loadEnv({ isDemoMode: true });
    const pgA = await svc.createPgProperty({
      name: 'PG Alpha', address: 'Noida', pgType: 'Boys', totalFloors: 2, totalRooms: 5,
      foodAvailability: 'Both',
      sharingConfigurations: [{ id: 'single', name: 'Single Sharing', bedCount: 1, withFoodRent: 7000, withoutFoodRent: 6000 }]
    });
    const pgB = await svc.createPgProperty({
      name: 'PG Beta', address: 'Noida', pgType: 'Boys', totalFloors: 2, totalRooms: 5,
      foodAvailability: 'Both',
      sharingConfigurations: [{ id: 'single', name: 'Single Sharing', bedCount: 1, withFoodRent: 7000, withoutFoodRent: 6000 }]
    });
    const rA = await svc.createPgRoomWithBeds({ pgId: pgA.id, roomNumber: '101', floor: '1st Floor', sharingType: 'Single', defaultBedRent: 7000 });
    const rA2 = await svc.createPgRoomWithBeds({ pgId: pgA.id, roomNumber: '102', floor: '1st Floor', sharingType: 'Single', defaultBedRent: 7000 });
    const rB = await svc.createPgRoomWithBeds({ pgId: pgB.id, roomNumber: '201', floor: '2nd Floor', sharingType: 'Single', defaultBedRent: 7000 });

    // 1. Newly created PG tenant
    const regNew = await svc.registerPgTenantWithAllocation({
      pgId: pgA.id, roomId: rA.room.id, bedId: rA.beds[0].id,
      name: 'Kunal Verma', mobile: '9876504455', email: 'kunal.v@gmail.com',
      gender: 'male', occupation: 'Student', emergencyContact: '9876500000',
      currentAddress: 'Noida Sec 22', idProofType: 'Aadhaar Card', documentNumber: '123456789012',
      foodPreference: 'With Food', advanceDueAmount: 7000, advancePaidAmount: 7000, advanceMethod: 'Cash',
      securityDepositAmount: 7000, securityDepositPaidAmount: 7000, securityDepositMethod: 'Cash',
      createTenantLogin: true
    });
    const tempPass = regNew.accountInfo.temporaryPassword;
    assert.ok(tempPass && tempPass.length >= 6);
    assert.equal(regNew.accountInfo.mobileNumber, '9876504455');

    win.openPgCredentialsModal(regNew.tenant, regNew.accountInfo);
    const htmlNew = modalBody.innerHTML;
    assert.ok(htmlNew.includes('9876504455'));
    assert.ok(htmlNew.includes('9876504455@tenant.rentora.app'));
    assert.ok(htmlNew.includes(tempPass));
    assert.ok(htmlNew.includes('id="pgBtnCopyLoginId"'));
    assert.ok(htmlNew.includes('id="pgBtnCopyAuthEmail"'));
    assert.ok(htmlNew.includes('id="pgBtnCopyMobile"'));
    assert.ok(htmlNew.includes('id="pgBtnCopyTempPassword"'));
    assert.ok(htmlNew.includes('id="pgBtnCopyAllCredentials"'));

    // 2 & 3. Individual Copy buttons + Copy All Credentials
    await win.copyPgTenantCredentials(extractAttr(htmlNew, 'pgBtnCopyLoginId', 'data-cred'), 'Tenant Login ID');
    await win.copyPgTenantCredentials(extractAttr(htmlNew, 'pgBtnCopyAuthEmail', 'data-cred'), 'Tenant App Auth Email');
    await win.copyPgTenantCredentials(extractAttr(htmlNew, 'pgBtnCopyMobile', 'data-cred'), 'Tenant Mobile Number');
    await win.copyPgTenantCredentials(extractAttr(htmlNew, 'pgBtnCopyTempPassword', 'data-cred'), 'Temporary Password');
    await win.copyPgTenantCredentials(extractAttr(htmlNew, 'pgBtnCopyAllCredentials', 'data-cred'), 'All Credentials');
    await Promise.resolve();

    assert.equal(copiedItems[0], '9876504455');
    assert.equal(copiedItems[1], '9876504455@tenant.rentora.app');
    assert.equal(copiedItems[2], '9876504455');
    assert.equal(copiedItems[3], tempPass);
    assert.ok(copiedItems[4].includes('Tenant Name: Kunal Verma'));
    assert.ok(copiedItems[4].includes('Tenant Login ID: 9876504455'));
    assert.ok(copiedItems[4].includes('Tenant App Auth Email: 9876504455@tenant.rentora.app'));
    assert.ok(copiedItems[4].includes('Mobile Number: 9876504455'));
    assert.ok(copiedItems[4].includes(`Temporary Password: ${tempPass}`));

    // 7. Duplicate account prevention in same PG remains intact
    await assert.rejects(
      () => svc.registerPgTenantWithAllocation({
        pgId: pgA.id, roomId: rA2.room.id, bedId: rA2.beds[0].id,
        name: 'Dup Tenant', mobile: '9876504455', email: 'dup@gmail.com',
        gender: 'male', occupation: 'Student', emergencyContact: '9876500000',
        currentAddress: 'Noida', idProofType: 'Aadhaar Card', documentNumber: '123456789012',
        foodPreference: 'With Food', createTenantLogin: true
      }),
      /already registered/i
    );

    // 4 & 5. Existing Rentora Tenant App account reused in PG Beta (same owner, same mobile)
    const regReused = await svc.registerPgTenantWithAllocation({
      pgId: pgB.id, roomId: rB.room.id, bedId: rB.beds[0].id,
      name: 'Kunal Verma', mobile: '9876504455', email: 'kunal.v@gmail.com',
      gender: 'male', occupation: 'Student', emergencyContact: '9876500000',
      currentAddress: 'Noida Sec 22', idProofType: 'Aadhaar Card', documentNumber: '123456789012',
      foodPreference: 'With Food', advanceDueAmount: 7000, advancePaidAmount: 7000, advanceMethod: 'Cash',
      securityDepositAmount: 7000, securityDepositPaidAmount: 7000, securityDepositMethod: 'Cash',
      createTenantLogin: true
    });
    assert.equal(regReused.accountInfo.accountMode, 'reused_linked');
    assert.equal(regReused.accountInfo.temporaryPassword, null);
    assert.equal(regReused.tenant.tenantAuthUid, regNew.tenant.tenantAuthUid);

    win.openPgCredentialsModal(regReused.tenant, regReused.accountInfo);
    const htmlReused = modalBody.innerHTML;
    assert.ok(htmlReused.includes('Existing account reused. Tenant must use their existing password.'));
    assert.ok(htmlReused.includes('9876504455'));
    assert.ok(htmlReused.includes('9876504455@tenant.rentora.app'));
    assert.ok(htmlReused.includes('id="pgBtnCopyLoginId"'));
    assert.ok(htmlReused.includes('id="pgBtnCopyAuthEmail"'));
    assert.ok(htmlReused.includes('id="pgBtnCopyMobile"'));
    assert.ok(htmlReused.includes('id="pgBtnCopyAllCredentials"'));
    assert.equal(htmlReused.includes('pgBtnCopyTempPassword'), false, 'Must NEVER show temp password copy for reused account');
    assert.equal(htmlReused.includes(tempPass), false, 'Must NEVER display password for reused account');

    const reusedAll = extractAttr(htmlReused, 'pgBtnCopyAllCredentials', 'data-cred');
    assert.ok(reusedAll.includes('Existing account reused. Please use your existing password.'));
    assert.equal(reusedAll.includes('Temporary Password:'), false);
    console.log('PASS [CM-1..5,7]: New account fields, Copy buttons, Copy All, Reused account, and duplicate prevention verified.');
  }

  // Case 6: Missing temporary credential shows clear error/status, not empty field
  {
    const { win, modalBody } = loadEnv({ isDemoMode: true });
    win.openPgCredentialsModal(
      { id: 't-miss', ownerId: 'owner-cred-1', name: 'Missing Pass User', roomNumber: '101', bedNumber: 'Bed 1', mobileNumber: '9999988888' },
      {
        created: true,
        accountMode: 'new_created',
        loginId: '9999988888',
        authEmail: '9999988888@tenant.rentora.app',
        mobileNumber: '9999988888',
        temporaryPassword: null,
        vaultStatus: 'functions_not_deployed'
      }
    );
    const htmlMiss = modalBody.innerHTML;
    assert.ok(htmlMiss.includes('id="pgCredTempPassMissing"'));
    assert.ok(htmlMiss.includes('Temporary password is unavailable in this session'));
    assert.equal(htmlMiss.includes('pgBtnCopyTempPassword'), false);
    const allMiss = extractAttr(htmlMiss, 'pgBtnCopyAllCredentials', 'data-cred');
    assert.equal(allMiss.includes('Temporary Password:'), false);
    console.log('PASS [CM-6]: Missing temporary credential renders clear status instead of blank/null password.');
  }

  // Case 8: Cross-owner credential access blocked
  {
    const { svc, win, modalBody } = loadEnv({
      isDemoMode: false,
      currentUser: { uid: 'owner-B', email: 'b@rentora.in' }
    });
    svc.state.pgTenants.push({
      id: 't-owner-a', ownerId: 'owner-A', name: 'Owner A Resident', mobileNumber: '9888877777',
      tenantAuthUid: 'uid-a', isFirstLogin: true
    });
    win.openPgCredentialsModal(
      { id: 't-owner-a', ownerId: 'owner-A', name: 'Owner A Resident', mobileNumber: '9888877777' },
      { created: true, accountMode: 'new_created', loginId: '9888877777', temporaryPassword: 'Secret@123' }
    );
    assert.ok(modalBody.innerHTML.includes('Unauthorized'));
    assert.equal(modalBody.innerHTML.includes('Secret@123'), false);
    await assert.rejects(
      () => svc.revealPgTenantTempPassword('t-owner-a', { ownerId: 'owner-B' }),
      /Unauthorized/
    );
    console.log('PASS [CM-8]: Cross-owner credential display and reveal strictly rejected.');
  }

  console.log('\nALL RENTORA PG CREDENTIALS MODAL & COPY TESTS PASSED!');
})();
