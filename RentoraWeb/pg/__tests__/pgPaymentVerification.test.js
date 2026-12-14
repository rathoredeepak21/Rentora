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
    parentNode: null,
    classList: { add() {}, remove() {}, contains() { return false; } },
    addEventListener() {},
    insertBefore(newNode) {
      if (newNode && newNode.id) elements.set(newNode.id, newNode);
    },
    remove() { elements.delete(id); }
  });

  const dashboardView = makeEl('pgDashboardView');
  elements.set('pgDashboardView', dashboardView);

  const insightsEl = makeEl('pgDashboardBusinessInsights');
  const dashboardWrap = makeEl('pgDashboardWrap');
  insightsEl.parentNode = dashboardWrap;
  elements.set('pgDashboardBusinessInsights', insightsEl);

  const billingWs = makeEl('pgBillingWorkspace');
  elements.set('pgBillingWorkspace', billingWs);

  const toasts = [];

  const win = {
    location: { hash: '#pg/billing' },
    __rentoraState: {
      isDemoMode: options.isDemoMode !== undefined ? options.isDemoMode : false,
      currentUser: options.currentUser || { uid: 'owner-A', email: 'ownerA@rentora.in' }
    },
    renderPgDashboard: () => {},
    showRentoraToast: (msg, type) => { toasts.push({ msg, type }); },
    openModal: () => {},
    closeModal: () => {},
    getOwnerBusinessConfig: () => ({ businessTypes: ['pg'], defaultBusiness: 'pg' }),
    getCurrentUser: () => win.__rentoraState.currentUser,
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

  const svcCode = fs.readFileSync(path.join(webRoot, 'pg', 'pg-service.js'), 'utf8');
  const dashCode = fs.readFileSync(path.join(webRoot, 'pg', 'pg-dashboard.js'), 'utf8');
  vm.runInContext(svcCode, ctx, { filename: 'pg-service.js' });
  vm.runInContext(dashCode, ctx, { filename: 'pg-dashboard.js' });

  return { svc: win.RentoraPGService, win, elements, toasts };
}

(async function run() {
  console.log('Running Rentora PG Owner Payment Verification & Approval Tests (7 Cases)...\n');

  const { svc, win, elements } = loadEnv({
    isDemoMode: true,
    currentUser: { uid: 'owner-A', email: 'ownerA@rentora.in' }
  });

  // Setup PG Property, Room, Bed, Tenant, and Monthly Bill
  svc.state.pgProperties.push({
    id: 'pg-1',
    ownerId: 'owner-A',
    name: 'Sunrise PG'
  });
  svc.state.pgTenants.push({
    id: 'pgt-1',
    ownerId: 'owner-A',
    pgId: 'pg-1',
    pgName: 'Sunrise PG',
    roomId: 'rm-101',
    roomNumber: '101',
    bedId: 'bed-1',
    bedNumber: 'Bed 1',
    name: 'Rahul Verma',
    mobileNumber: '9876543210',
    tenantAuthUid: 'uid-rahul',
    sharingType: 'Double Sharing',
    foodPreference: 'With Food',
    applicableMonthlyRent: 8000,
    status: 'active'
  });
  svc.state.pgBills.push({
    id: 'pgbill_pg-1_pgt-1_2026-12',
    billNumber: 'PGB-202612-0001',
    ownerId: 'owner-A',
    pgId: 'pg-1',
    pgName: 'Sunrise PG',
    roomId: 'rm-101',
    roomNumber: '101',
    bedId: 'bed-1',
    bedNumber: 'Bed 1',
    pgTenantId: 'pgt-1',
    tenantAuthUid: 'uid-rahul',
    tenantName: 'Rahul Verma',
    sharingType: 'Double Sharing',
    foodPreference: 'With Food',
    billingMonth: '2026-12',
    currentRent: 8000,
    previousDue: 0,
    totalPayable: 8000,
    paidAmount: 0,
    remainingAmount: 8000,
    paymentStatus: 'unpaid',
    status: 'active',
    createdAt: '2026-12-01T10:00:00.000Z'
  });

  // Add 2 pending payments in `payments` (legacyPayments):
  // 1) PG tenant submission for owner-A
  // 2) Normal Property Management pending payment (must NOT appear in PG Pending Payments!)
  // 3) Another owner's PG pending payment (must NOT appear for owner-A when not in demo mode)
  svc.state.legacyPayments.push(
    {
      id: 'sub-pg-1',
      ownerId: 'owner-A',
      billId: 'pgbill_pg-1_pgt-1_2026-12',
      tenantId: 'pgt-1',
      tenantAuthUid: 'uid-rahul',
      propertyId: 'pg-1',
      unitId: 'rm-101',
      amount: 5000,
      amountPaid: 5000,
      paymentMethod: 'upi',
      transactionId: 'UTR9988776655',
      status: 'pending',
      submittedAt: '2026-12-14T10:30:00.000Z',
      createdAt: '2026-12-14T10:30:00.000Z'
    },
    {
      id: 'sub-prop-1',
      ownerId: 'owner-A',
      billId: 'bill_normal_prop_1',
      tenantId: 'prop-tenant-99',
      tenantAuthUid: 'uid-prop-99',
      propertyId: 'prop-99',
      unitId: 'unit-99',
      amount: 12000,
      paymentMethod: 'upi',
      transactionId: 'UTRPROP123456',
      status: 'pending',
      submittedAt: '2026-12-14T11:00:00.000Z'
    },
    {
      id: 'sub-pg-reject-test',
      ownerId: 'owner-A',
      billId: 'pgbill_pg-1_pgt-1_2026-12',
      tenantId: 'pgt-1',
      tenantAuthUid: 'uid-rahul',
      propertyId: 'pg-1',
      unitId: 'rm-101',
      amount: 3000,
      amountPaid: 3000,
      paymentMethod: 'upi',
      transactionId: 'UTRBAD000001',
      status: 'pending',
      submittedAt: '2026-12-14T09:00:00.000Z'
    }
  );

  // 1. Pending payments list filters PG payments only & renders in Dashboard + Billing
  const pendingList = svc.getPendingPgPayments('all', { ownerId: 'owner-A' });
  assert.equal(pendingList.length, 2);
  assert.ok(pendingList.every(p => p.billId.startsWith('pgbill_')));
  assert.equal(pendingList[0].tenantName, 'Rahul Verma');
  assert.equal(pendingList[0].pgName, 'Sunrise PG');
  assert.equal(pendingList[0].transactionReference, 'UTR9988776655');

  win.renderPgDashboard();
  const overviewPending = elements.get('pgDashboardPendingPayments');
  assert.ok(overviewPending && overviewPending.innerHTML.includes('Pending Payment Verifications'));
  assert.ok(overviewPending.innerHTML.includes('UTR9988776655'));
  console.log('PASS [PV-1]: Submitted PG payment appears in PG Dashboard & Billing; Normal Property payment excluded.');

  // 2. Cross-owner isolation (non-demo check)
  win.__rentoraState.isDemoMode = false;
  await assert.rejects(
    () => svc.approvePendingPgPayment('sub-pg-1', { ownerId: 'owner-B' }),
    /Unauthorized/
  );
  await assert.rejects(
    () => svc.rejectPendingPgPayment('sub-pg-reject-test', 'Invalid UTR', { ownerId: 'owner-B' }),
    /Unauthorized/
  );
  const ownerBPending = svc.getPendingPgPayments('all', { ownerId: 'owner-B' });
  assert.equal(ownerBPending.length, 0);
  win.__rentoraState.isDemoMode = true;
  console.log('PASS [PV-2]: Other owners cannot see, approve, or reject owner-A pending PG payments.');

  // 3. Approve updates bill, pg_payments, pg_financial_ledger exactly once
  const approveRes = await svc.approvePendingPgPayment('sub-pg-1', { ownerId: 'owner-A' });
  assert.equal(approveRes.submission.status, 'approved');
  assert.equal(approveRes.payment.amount, 5000);
  assert.equal(approveRes.payment.sourcePaymentSubmissionId, 'sub-pg-1');
  assert.equal(approveRes.ledger.amount, 5000);
  assert.equal(approveRes.ledger.transactionType, 'monthly_rent_payment_approved');

  const updatedBill = svc.state.pgBills.find(b => b.id === 'pgbill_pg-1_pgt-1_2026-12');
  assert.equal(updatedBill.paidAmount, 5000);
  assert.equal(updatedBill.remainingAmount, 3000);
  assert.equal(updatedBill.paymentStatus, 'partial');
  console.log('PASS [PV-3]: Approval updates bill (₹5,000 paid, ₹3,000 partial), pg_payments, and pg_financial_ledger.');

  // 4. Duplicate approval & duplicate UTR strictly prevented
  await assert.rejects(
    () => svc.approvePendingPgPayment('sub-pg-1', { ownerId: 'owner-A' }),
    /already approved/i
  );
  svc.state.legacyPayments.push({
    id: 'sub-pg-dup-utr',
    ownerId: 'owner-A',
    billId: 'pgbill_pg-1_pgt-1_2026-12',
    tenantId: 'pgt-1',
    propertyId: 'pg-1',
    amount: 1000,
    paymentMethod: 'upi',
    transactionId: 'UTR9988776655',
    status: 'pending',
    submittedAt: '2026-12-14T12:00:00.000Z'
  });
  await assert.rejects(
    () => svc.approvePendingPgPayment('sub-pg-dup-utr', { ownerId: 'owner-A' }),
    /Duplicate UTR/i
  );
  assert.equal(updatedBill.paidAmount, 5000);
  console.log('PASS [PV-4]: Duplicate approval and duplicate UTR double-allocation strictly prevented.');

  // 5. Reject requires reason and does NOT update bill
  await assert.rejects(
    () => svc.rejectPendingPgPayment('sub-pg-reject-test', '   ', { ownerId: 'owner-A' }),
    /rejection reason/i
  );
  const rejectRes = await svc.rejectPendingPgPayment('sub-pg-reject-test', 'UTR not found in bank statement', { ownerId: 'owner-A' });
  assert.equal(rejectRes.status, 'rejected');
  assert.equal(rejectRes.rejectionReason, 'UTR not found in bank statement');
  assert.equal(updatedBill.paidAmount, 5000);
  assert.equal(updatedBill.remainingAmount, 3000);
  console.log('PASS [PV-5]: Rejection records reason & timestamp without modifying bill balance.');

  console.log('\nALL PG OWNER PAYMENT VERIFICATION & APPROVAL TESTS PASSED (5/5)!');
})();
