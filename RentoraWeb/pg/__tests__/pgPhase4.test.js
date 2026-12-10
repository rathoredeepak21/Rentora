const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const webRoot = path.resolve(__dirname, '..', '..');

function loadPgModules() {
  const win = {
    __rentoraState: { isDemoMode: true, currentUser: { uid: 'owner-p4', email: 'p4@test.com' } },
    renderPgDashboard: () => {},
    showRentoraToast: () => {},
    localStorage: {
      _m: new Map(),
      getItem(k) { return this._m.has(k) ? this._m.get(k) : null; },
      setItem(k, v) { this._m.set(k, String(v)); }
    }
  };
  win.window = win;
  const ctx = vm.createContext(win);
  ctx.console = console;
  vm.runInContext(fs.readFileSync(path.join(webRoot, 'pg', 'pg-service.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(webRoot, 'pg', 'pg-billing-pdf.js'), 'utf8'), ctx);
  return { svc: win.RentoraPGService, pdf: win.RentoraPGBillingPDF };
}

(async () => {
  console.log('Running Rentora PG Phase 4 Monthly Billing & Payment Collection Tests...\n');
  const { svc, pdf } = loadPgModules();

  // Setup PG Property with Food Availability = Both and Triple sharing rates
  const pg1 = await svc.createPgProperty({
    name: 'Shree Krishna PG',
    address: 'Sector 22, Noida',
    pgType: 'Boys',
    totalFloors: 2,
    totalRooms: 4,
    foodAvailability: 'Both',
    sharingConfigs: [
      { id: 'triple', sharingName: 'Triple', bedCount: 3, withFoodRent: 6500, withoutFoodRent: 5000 }
    ]
  });
  await svc.savePgSettings({
    businessName: 'Krishna Hospitality',
    phone: '+91 98100 11223',
    address: 'Sector 22, Noida',
    upiId: 'krishna.pg@upi'
  });

  const room101 = await svc.createPgRoomWithBeds({
    pgId: pg1.id, roomNumber: '101', floor: '1st Floor',
    sharingType: 'Triple', sharingConfigId: 'triple', sharingName: 'Triple', defaultBedRent: 6500
  });
  // Keep Bed 3 VACANT to verify vacant beds are never billed!

  const baseInfo = {
    pgId: pg1.id,
    roomId: room101.room.id,
    gender: 'Male',
    occupation: 'Software Engineer',
    emergencyContact: '9800000001',
    currentAddress: 'Noida, UP',
    idProofType: 'Aadhaar Card',
    documentNumber: '123456789012',
    moveInDate: '2026-10-01',
    advanceStatus: 'paid',
    advanceMethod: 'Cash',
    securityDepositAmount: 10000,
    securityDepositPaidAmount: 10000,
    securityDepositStatus: 'paid',
    securityDepositMethod: 'Cash',
    createTenantLogin: false
  };

  // Same Room 101: Bed 1 Tenant A = With Food (₹6,500), Bed 2 Tenant B = Without Food (₹5,000)
  const tA = (await svc.registerPgTenantWithAllocation({
    ...baseInfo,
    bedId: room101.beds[0].id,
    name: 'Tenant A (With Food)',
    mobile: '9811111111',
    email: 'tenanta@gmail.com',
    foodPreference: 'With Food',
    advanceDueAmount: 6500,
    advancePaidAmount: 6500
  })).tenant;

  const tB = (await svc.registerPgTenantWithAllocation({
    ...baseInfo,
    bedId: room101.beds[1].id,
    name: 'Tenant B (Without Food)',
    mobile: '9822222222',
    email: 'tenantb@yahoo.com',
    foodPreference: 'Without Food',
    advanceDueAmount: 5000,
    advancePaidAmount: 5000
  })).tenant;

  // Raise PG config rates AFTER tenant allocation to prove bill generation uses tenant's stored applicableMonthlyRent!
  await svc.updatePgProperty(pg1.id, {
    sharingConfigs: [
      { id: 'triple', sharingName: 'Triple', bedCount: 3, withFoodRent: 9000, withoutFoodRent: 7500 }
    ]
  });

  // 1-3. Eligible check (2 occupied tenants, vacant Bed 3 excluded) + Bulk Bill Generation for 2026-11
  const eligible = svc.getEligiblePgTenantsForBilling(pg1.id);
  assert.equal(eligible.length, 2);

  const novBulk = await svc.generateBulkPgBills({
    pgId: pg1.id,
    billingMonth: '2026-11',
    billDate: '2026-11-01',
    dueDate: '2026-11-10'
  });
  assert.equal(novBulk.generated.length, 2);
  const billANov = novBulk.generated.find(b => b.pgTenantId === tA.id);
  const billBNov = novBulk.generated.find(b => b.pgTenantId === tB.id);

  assert.equal(billANov.currentRent, 6500, 'Must use stored applicableMonthlyRent ₹6,500, not latest ₹9,000 PG config');
  assert.equal(billANov.foodPreference, 'With Food');
  assert.equal(billANov.sharingType, 'Triple');
  assert.equal(billANov.paymentStatus, 'unpaid');
  assert.equal(billBNov.currentRent, 5000, 'Same room Without Food tenant must be billed ₹5,000');
  assert.equal(billBNov.foodPreference, 'Without Food');
  assert.notEqual(billANov.billNumber, billBNov.billNumber, 'Each bill must have a unique bill number');
  console.log('PASS [P4-1..3]: Multi-tenant bulk billing used individual historical food-wise rents (₹6,500 & ₹5,000) in the same room and excluded vacant Bed 3.');

  // 4. Duplicate bill prevention (both single & bulk)
  await assert.rejects(
    () => svc.generatePgBillForTenant({ pgId: pg1.id, pgTenantId: tA.id, billingMonth: '2026-11' }),
    /already exists/
  );
  const dupBulk = await svc.generateBulkPgBills({ pgId: pg1.id, billingMonth: '2026-11' });
  assert.equal(dupBulk.generated.length, 0);
  assert.equal(dupBulk.skippedExisting.length, 2);
  console.log('PASS [P4-4]: Duplicate monthly bills strictly prevented for same tenant & billing month.');

  // 5 & 7-9. Full Payment, Partial Payment, Overpayment prevention, UPI/Cash/Bank/Other rules, Idempotency
  // Full pay Tenant B Nov via Cash (no reference required / stored null)
  const payB = await svc.recordPgBillPayment({
    pgBillId: billBNov.id,
    amount: 5000,
    paymentDate: '2026-11-05',
    paymentMethod: 'Cash',
    transactionReference: 'SHOULD_BE_IGNORED',
    idempotencyKey: 'key-b-nov-1'
  });
  assert.equal(payB.bill.paymentStatus, 'paid');
  assert.equal(payB.bill.remainingAmount, 0);
  assert.equal(payB.payment.transactionReference, null);

  // UPI without UTR rejected for Tenant A Nov
  await assert.rejects(
    () => svc.recordPgBillPayment({
      pgBillId: billANov.id, amount: 2500, paymentMethod: 'UPI', transactionReference: '   '
    }),
    /UTR is mandatory/
  );
  // Payment > outstanding rejected
  await assert.rejects(
    () => svc.recordPgBillPayment({
      pgBillId: billANov.id, amount: 7000, paymentMethod: 'Cash'
    }),
    /exceeds remaining balance/
  );

  // Partial payment ₹2,500 on Tenant A Nov via UPI + trimmed UTR -> remaining ₹4,000
  const payA1 = await svc.recordPgBillPayment({
    pgBillId: billANov.id,
    amount: 2500,
    paymentDate: '2026-11-06',
    paymentMethod: 'UPI',
    transactionReference: '  UTR-1106-A  ',
    idempotencyKey: 'key-a-nov-1'
  });
  assert.equal(payA1.bill.paymentStatus, 'partial');
  assert.equal(payA1.bill.paidAmount, 2500);
  assert.equal(payA1.bill.remainingAmount, 4000);
  assert.equal(payA1.payment.transactionReference, 'UTR-1106-A');

  // Duplicate payment submission with same idempotencyKey blocked!
  await assert.rejects(
    () => svc.recordPgBillPayment({
      pgBillId: billANov.id,
      amount: 1000,
      paymentMethod: 'Cash',
      idempotencyKey: 'key-a-nov-1'
    }),
    /Duplicate payment submission/
  );
  console.log('PASS [P4-5..10]: Full/Partial/Overpayment/Duplicate payment guards and UPI/Cash rules passed.');

  // 6. Previous Due Carry-Forward (2026-12 & 2027-01 without double counting!)
  const decBulk = await svc.generateBulkPgBills({ pgId: pg1.id, billingMonth: '2026-12', billDate: '2026-12-01', dueDate: '2026-12-10' });
  const billADec = decBulk.generated.find(b => b.pgTenantId === tA.id);
  const billBDec = decBulk.generated.find(b => b.pgTenantId === tB.id);

  assert.equal(billBDec.previousDue, 0, 'Paid Nov bill must carry ₹0 previous due');
  assert.equal(billBDec.totalPayable, 5000);
  assert.equal(billADec.previousDue, 4000, 'Partial Nov bill (₹6,500 - ₹2,500) must carry exact ₹4,000 previous due');
  assert.equal(billADec.totalPayable, 10500, 'Total Payable = Current Rent ₹6,500 + Previous Due ₹4,000');

  // Prove historical Nov bill was NOT altered when Dec was generated
  assert.equal(svc.state.pgBills.find(b => b.id === billANov.id).paidAmount, 2500);
  assert.equal(svc.state.pgBills.find(b => b.id === billANov.id).currentRent, 6500);

  // Generate 2027-01 for Tenant A -> previousDue = ₹10,500 (NOT ₹4,000 + ₹10,500!)
  const billAJan = await svc.generatePgBillForTenant({ pgId: pg1.id, pgTenantId: tA.id, billingMonth: '2027-01' });
  assert.equal(billAJan.previousDue, 10500, 'Previous due must NEVER duplicate across multiple months');
  assert.equal(billAJan.totalPayable, 17000);

  // Pay ₹5,000 on Tenant A Jan bill via Bank Transfer (optional blank ref) -> FIFO clears ₹4,000 Nov + ₹1,000 Dec!
  const payA2 = await svc.recordPgBillPayment({
    pgBillId: billAJan.id,
    amount: 5000,
    paymentDate: '2027-01-04',
    paymentMethod: 'Bank Transfer',
    transactionReference: '' // optional!
  });
  assert.equal(payA2.bill.remainingAmount, 12000);
  assert.equal(payA2.payment.paymentMethod, 'Bank Transfer');
  assert.equal(payA2.payment.transactionReference, null);

  // Check bill-wise ledger: Nov must now be PAID, Dec must have remaining ₹5,500 (current) + ₹0 prev due!
  const tALedger = svc.getPgTenantBills(tA.id);
  const novState = tALedger.find(b => b.id === billANov.id);
  const decState = tALedger.find(b => b.id === billADec.id);
  assert.equal(novState.paymentStatus, 'paid');
  assert.equal(novState.currentBillRemaining, 0);
  assert.equal(decState.previousDueRemaining, 0);
  assert.equal(decState.currentBillPaid, 1000);
  assert.equal(decState.currentBillRemaining, 5500);

  // Pay remaining on Tenant B Dec via Other with optional reference
  await svc.recordPgBillPayment({
    pgBillId: billBDec.id,
    amount: 5000,
    paymentDate: '2026-12-05',
    paymentMethod: 'Other',
    transactionReference: 'CHQ-109'
  });
  console.log('PASS [P4-11]: Previous due carry-forward, chronological FIFO clearing, Bank Transfer / Other optional refs, and bill-wise ledger verified.');

  // 11. Separation of Security Deposit, Advance Rent & Monthly Rent in Dashboard
  const billingSummaryAll = svc.computePgBillingSummary(pg1.id, 'all');
  // Tenant A billed 6500*3 = 19500, paid 2500+5000 = 7500, rem 12000
  // Tenant B billed 5000*2 = 10000, paid 5000+5000 = 10000, rem 0
  // Total Billed = 29500, Collected = 17500, Outstanding = 12000 (Security deposits ₹20,000 + Advance ₹11,500 strictly excluded!)
  assert.equal(billingSummaryAll.totalRentBilled, 29500);
  assert.equal(billingSummaryAll.totalCollected, 17500);
  assert.equal(billingSummaryAll.totalOutstanding, 12000);
  assert.equal(billingSummaryAll.monthlyRentCollectedAllTime, 17500);
  assert.equal(billingSummaryAll.advanceRentReceived, 11500);
  assert.equal(billingSummaryAll.totalSecurityDepositsHeld, 20000);

  // Verify inactive tenant cannot be billed & payment history rows are strictly append-only (all payments still present)
  tB.status = 'inactive';
  await assert.rejects(
    () => svc.generatePgBillForTenant({ pgId: pg1.id, pgTenantId: tB.id, billingMonth: '2027-02' }),
    /inactive tenant/
  );
  assert.equal(svc.state.pgPayments.filter(p => p.paymentCategory === 'monthly_rent').length, 4);
  console.log('PASS [P4-12]: Advance Rent & Security Deposit separation, inactive tenant exclusion, and append-only payment history verified.');

  // 13. PDF Monthly Bill & Official Receipt HTML generation (with Devanagari Unicode & ₹)
  const billPaymentsA1 = svc.getPgBillPayments(billANov.id);
  const billPdfHtml = pdf.buildPgMonthlyBillPdfHtml(novState, pg1, svc.state.pgSettings, billPaymentsA1);
  assert.ok(billPdfHtml.includes('RENTORA PG MANAGEMENT'));
  assert.ok(billPdfHtml.includes(novState.billNumber));
  assert.ok(billPdfHtml.includes('With Food'));
  assert.ok(billPdfHtml.includes('Triple'));
  assert.ok(billPdfHtml.includes('₹6,500'));
  assert.ok(billPdfHtml.includes('UTR-1106-A'));

  const receiptHtml = pdf.buildPgPaymentReceiptPdfHtml(payA1.payment, novState, pg1, svc.state.pgSettings);
  assert.ok(receiptHtml.includes(payA1.payment.receiptNumber));
  assert.ok(receiptHtml.includes('₹2,500'));
  assert.ok(receiptHtml.includes('UTR-1106-A'));
  assert.ok(receiptHtml.includes('Noto Sans Devanagari'));

  const cashReceiptHtml = pdf.buildPgPaymentReceiptPdfHtml(payB.payment, billBNov, pg1, svc.state.pgSettings);
  assert.ok(cashReceiptHtml.includes('Not Required (Cash)'));
  console.log('PASS [P4-13]: On-demand Monthly Rent Bill & Payment Receipt PDF HTML verified.');

  // 14. Bill PDF layout fix check: additional charges, notes/terms, UPI info & continuous flow markers
  const priyaBill = svc.decorateAllPgBills([
    {
      id: 'pgbill-demo-2', billNumber: 'PGB-202611-0002', ownerId: 'owner-p4', pgId: pg1.id, pgName: pg1.name,
      roomNumber: '102', bedNumber: 'Bed 1', pgTenantId: 'pgt-priya', tenantName: 'Priya Kumari',
      tenantMobile: '9822211002', tenantEmail: 'priya.kumari@gmail.com',
      sharingType: 'Double', foodPreference: 'With Food', applicableMonthlyRent: 7500,
      billingMonth: '2026-11', billDate: '2026-11-01', dueDate: '2026-11-10',
      currentRent: 7500, previousDue: 500, paidAmount: 4500,
      additionalCharges: [{ label: 'Electricity Usage', amount: 400 }],
      notes: 'Due by 10th', status: 'active'
    }
  ])[0];
  const priyaHtml = pdf.buildPgMonthlyBillPdfHtml(priyaBill, pg1, { ...svc.state.pgSettings, terms: 'Late fee after 10th' }, []);
  assert.ok(priyaHtml.includes('pg-bill-pdf-root'));
  assert.ok(priyaHtml.includes('PGB-202611-0002'));
  assert.ok(priyaHtml.includes('Electricity Usage'));
  assert.ok(priyaHtml.includes('₹8,400')); // 7500 + 500 + 400
  assert.ok(priyaHtml.includes('₹3,900')); // 8400 - 4500
  assert.ok(priyaHtml.includes('Late fee after 10th'));
  assert.ok(!priyaHtml.includes('page-break-before:always') && !priyaHtml.includes('page-break-after:always'));
  console.log('PASS [P4-14]: Monthly bill PDF supports additional charges, notes/terms & continuous top-aligned layout.');

  // 15. UPI Payment QR Code accuracy & owner isolation tests
  const extractQrDataUri = (htmlStr) => {
    const m = htmlStr.match(/data-qr-url="([^"]+)"/);
    if (!m) return '';
    const u = new URL(m[1].replace(/&amp;/g, '&'));
    return u.searchParams.get('data') || '';
  };
  assert.ok(priyaHtml.includes('https://api.qrserver.com/v1/create-qr-code/'));
  assert.equal(extractQrDataUri(priyaHtml), 'upi://pay?pa=krishna.pg@upi&pn=Krishna%20Hospitality&am=3900&cu=INR');

  const unpaidQrHtml = pdf.buildPgMonthlyBillPdfHtml(
    { ...priyaBill, paymentStatus: 'unpaid', paidAmount: 0, totalPaymentAllocated: 0, remainingAmount: 8400 },
    pg1, svc.state.pgSettings, []
  );
  assert.equal(extractQrDataUri(unpaidQrHtml), 'upi://pay?pa=krishna.pg@upi&pn=Krishna%20Hospitality&am=8400&cu=INR');

  const paidQrHtml = pdf.buildPgMonthlyBillPdfHtml(
    { ...priyaBill, paymentStatus: 'paid', paidAmount: 8400, totalPaymentAllocated: 8400, remainingAmount: 0 },
    pg1, svc.state.pgSettings, []
  );
  assert.ok(!paidQrHtml.includes('api.qrserver.com/v1/create-qr-code'));
  assert.equal(extractQrDataUri(paidQrHtml), '');
  assert.ok(paidQrHtml.includes('Bill paid in full'));

  const noUpiHtml = pdf.buildPgMonthlyBillPdfHtml(
    { ...priyaBill, paymentStatus: 'unpaid', paidAmount: 0, remainingAmount: 8400 },
    { ...pg1, upiId: '' }, { ...svc.state.pgSettings, upiId: '' }, []
  );
  assert.ok(!noUpiHtml.includes('api.qrserver.com/v1/create-qr-code'));
  assert.equal(extractQrDataUri(noUpiHtml), '');
  assert.ok(!noUpiHtml.includes('krishna.pg@upi'));

  const crossOwnerHtml = pdf.buildPgMonthlyBillPdfHtml(
    { ...priyaBill, ownerId: 'owner-other' },
    pg1, { ...svc.state.pgSettings, ownerId: 'owner-p4', upiId: 'leaked@upi' }, []
  );
  assert.ok(!crossOwnerHtml.includes('leaked@upi'));
  assert.equal(extractQrDataUri(crossOwnerHtml), '');
  console.log('PASS [P4-15]: UPI Payment QR Code URI, partial/unpaid/paid behavior, missing-UPI safety & owner isolation verified.');

  console.log('\nALL PG PHASE 4 MONTHLY BILLING & PAYMENT TESTS PASSED!');
})();
