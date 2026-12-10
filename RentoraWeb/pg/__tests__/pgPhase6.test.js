const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const webRoot = path.resolve(__dirname, '..', '..');

function loadPgModules() {
  const win = {
    __rentoraState: { isDemoMode: true, currentUser: { uid: 'owner-p6', email: 'owner6@test.com' } },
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
  vm.runInContext(fs.readFileSync(path.join(webRoot, 'pg', 'pg-reports-service.js'), 'utf8'), ctx);
  return {
    svc: win.RentoraPGService,
    pdf: win.RentoraPGBillingPDF,
    rep: win.RentoraPGReports
  };
}

(async () => {
  console.log('Running Rentora PG Phase 6 Same-Day Pro-Rata Bed Transfer & Settlement Tests...\n');
  const { svc, pdf, rep } = loadPgModules();

  await svc.savePgSettings({
    businessName: 'Krishna PG Holdings',
    phone: '+91 98111 00001',
    upiId: 'krishna.p6@upi'
  });

  // ---------------------------------------------------------------------------
  // [P6-Prorate-1..5] Exact Calendar & Date-Boundary Same-Day Pro-Rata Engine
  // ---------------------------------------------------------------------------
  // 1. Transfer on 1st of a month (0 days old, full month new)
  const pFirst = svc.computeProratedRentBreakdown({ transferDate: '2026-12-01', oldMonthlyRent: 6000, newMonthlyRent: 9000 });
  assert.equal(pFirst.totalDaysInMonth, 31);
  assert.equal(pFirst.oldDays, 0);
  assert.equal(pFirst.newDays, 31);
  assert.equal(pFirst.proratedOldRent, 0);
  assert.equal(pFirst.proratedNewRent, 9000);
  assert.equal(pFirst.proratedMonthTotal, 9000);
  assert.equal(pFirst.proratedDelta, 3000);
  console.log('PASS [P6-1]: Transfer on 1st of month -> 0d old + 31d new = ₹9,000 (+₹3,000 delta).');

  // 2. Transfer in the middle of a 31-day month (16 Dec: 1–15 old @ ₹6k, 16–31 new @ ₹9k)
  const pMid31 = svc.computeProratedRentBreakdown({ transferDate: '2026-12-16', oldMonthlyRent: 6000, newMonthlyRent: 9000 });
  assert.equal(pMid31.totalDaysInMonth, 31);
  assert.equal(pMid31.oldDays, 15);
  assert.equal(pMid31.newDays, 16);
  assert.equal(pMid31.oldPeriodStart, '2026-12-01');
  assert.equal(pMid31.oldPeriodEnd, '2026-12-15');
  assert.equal(pMid31.newPeriodStart, '2026-12-16');
  assert.equal(pMid31.newPeriodEnd, '2026-12-31');
  assert.equal(pMid31.proratedOldRent, Math.round((6000 * 15) / 31)); // 2903
  assert.equal(pMid31.proratedNewRent, Math.round((9000 * 16) / 31)); // 4645
  assert.equal(pMid31.proratedMonthTotal, 2903 + 4645); // 7548
  assert.equal(pMid31.proratedDelta, 7548 - 6000); // +1548
  console.log('PASS [P6-2]: Mid-month 31-day transfer (16 Dec) -> 15d @ ₹6k (₹2,903) + 16d @ ₹9k (₹4,645) = ₹7,548 (+₹1,548).');

  // 3. February non-leap year (2025 -> 28 days)
  assert.equal(svc.getDaysInCalendarMonth(2025, 2), 28);
  const pFebNonLeap = svc.computeProratedRentBreakdown({ transferDate: '2025-02-15', oldMonthlyRent: 5600, newMonthlyRent: 8400 });
  assert.equal(pFebNonLeap.totalDaysInMonth, 28);
  assert.equal(pFebNonLeap.oldDays, 14);
  assert.equal(pFebNonLeap.newDays, 14);
  assert.equal(pFebNonLeap.proratedOldRent, 2800);
  assert.equal(pFebNonLeap.proratedNewRent, 4200);
  assert.equal(pFebNonLeap.proratedDelta, 1400);
  console.log('PASS [P6-3]: February non-leap year (28 days) -> 14d @ ₹5.6k + 14d @ ₹8.4k = ₹7,000 (+₹1,400).');

  // 4. February leap year (2024 -> 29 days)
  assert.equal(svc.getDaysInCalendarMonth(2024, 2), 29);
  const pFebLeap = svc.computeProratedRentBreakdown({ transferDate: '2024-02-15', oldMonthlyRent: 5800, newMonthlyRent: 8700 });
  assert.equal(pFebLeap.totalDaysInMonth, 29);
  assert.equal(pFebLeap.oldDays, 14);
  assert.equal(pFebLeap.newDays, 15);
  assert.equal(pFebLeap.proratedOldRent, 2800);
  assert.equal(pFebLeap.proratedNewRent, 4500);
  assert.equal(pFebLeap.proratedDelta, 1500);
  console.log('PASS [P6-4]: February leap year (29 days) -> 14d @ ₹5.8k + 15d @ ₹8.7k = ₹7,300 (+₹1,500).');

  // 5. Final day of month (31 Dec -> 30d old + 1d new)
  const pLast = svc.computeProratedRentBreakdown({ transferDate: '2026-12-31', oldMonthlyRent: 6200, newMonthlyRent: 9300 });
  assert.equal(pLast.totalDaysInMonth, 31);
  assert.equal(pLast.oldDays, 30);
  assert.equal(pLast.newDays, 1);
  assert.equal(pLast.proratedOldRent, 6000);
  assert.equal(pLast.proratedNewRent, 300);
  assert.equal(pLast.proratedMonthTotal, 6300);
  assert.equal(pLast.proratedDelta, 100);
  console.log('PASS [P6-5]: Final day of month (31 Dec) -> 30d @ ₹6.2k (₹6,000) + 1d @ ₹9.3k (₹300) = ₹6,300 (+₹100).');

  // ---------------------------------------------------------------------------
  // Setup Owner A PGs, Rooms, Beds & Stranger Owner Isolation
  // ---------------------------------------------------------------------------
  const pg1 = await svc.createPgProperty({
    name: 'Alpha PG',
    address: 'Sector 22, Noida',
    pgType: 'Boys',
    totalFloors: 3,
    totalRooms: 6,
    foodAvailability: 'Both',
    sharingConfigs: [
      { id: 'single', sharingName: 'Single', bedCount: 1, withFoodRent: 9000, withoutFoodRent: 8000 },
      { id: 'double', sharingName: 'Double', bedCount: 2, withFoodRent: 6000, withoutFoodRent: 5000 },
      { id: 'triple', sharingName: 'Triple', bedCount: 3, withFoodRent: 5000, withoutFoodRent: 4000 },
      { id: 'dorm', sharingName: 'Quad', bedCount: 4, withFoodRent: 4500, withoutFoodRent: 3500 }
    ]
  });

  const pg2 = await svc.createPgProperty({
    name: 'Beta Residency PG',
    address: 'Sector 62, Noida',
    pgType: 'Co-living',
    totalFloors: 2,
    totalRooms: 3,
    foodAvailability: 'Both',
    sharingConfigs: [
      { id: 'single', sharingName: 'Single', bedCount: 1, withFoodRent: 9000, withoutFoodRent: 8000 },
      { id: 'triple', sharingName: 'Triple', bedCount: 3, withFoodRent: 5000, withoutFoodRent: 4000 }
    ]
  });

  // PG1 rooms
  const r1Double = await svc.createPgRoomWithBeds({ pgId: pg1.id, roomNumber: '101', floor: '1st Floor', sharingType: 'Double', sharingConfigId: 'double', defaultBedRent: 6000 });
  const r1Single = await svc.createPgRoomWithBeds({ pgId: pg1.id, roomNumber: '102', floor: '1st Floor', sharingType: 'Single', sharingConfigId: 'single', defaultBedRent: 9000 });
  const r1SingleB = await svc.createPgRoomWithBeds({ pgId: pg1.id, roomNumber: '104', floor: '1st Floor', sharingType: 'Single', sharingConfigId: 'single', defaultBedRent: 9000 });
  const r1Triple = await svc.createPgRoomWithBeds({ pgId: pg1.id, roomNumber: '103', floor: '2nd Floor', sharingType: 'Triple', sharingConfigId: 'triple', defaultBedRent: 5000 });
  const r1Quad = await svc.createPgRoomWithBeds({ pgId: pg1.id, roomNumber: '105', floor: '2nd Floor', sharingType: 'Custom', customSharingCount: 4, sharingConfigId: 'dorm', sharingName: 'Quad', defaultBedRent: 4500 });

  // PG2 rooms
  const r2Single = await svc.createPgRoomWithBeds({ pgId: pg2.id, roomNumber: '201', floor: '1st Floor', sharingType: 'Single', sharingConfigId: 'single', defaultBedRent: 9000 });
  const r2Triple = await svc.createPgRoomWithBeds({ pgId: pg2.id, roomNumber: '202', floor: '1st Floor', sharingType: 'Triple', sharingConfigId: 'triple', defaultBedRent: 5000 });
  const r2DoubleSwap = await svc.createPgRoomWithBeds({ pgId: pg2.id, roomNumber: '203', floor: '2nd Floor', sharingType: 'Triple', sharingConfigId: 'triple', defaultBedRent: 5000 });

  // Other Owner's PG for cross-owner isolation test
  svc.state.pgProperties.push({
    id: 'pg-other-owner',
    ownerId: 'owner-stranger',
    name: 'Stranger PG',
    address: 'Other City',
    foodAvailability: 'Both',
    sharingConfigs: [{ id: 'single', sharingName: 'Single', bedCount: 1, withFoodRent: 9000, withoutFoodRent: 8000 }]
  });
  const strangerRoomId = 'room-stranger-1';
  const strangerBedId = 'bed-stranger-1';
  svc.state.pgRooms.push({ id: strangerRoomId, ownerId: 'owner-stranger', pgId: 'pg-other-owner', roomNumber: '901', floor: '1st', sharingType: 'Single', totalBeds: 1 });
  svc.state.pgBeds.push({ id: strangerBedId, ownerId: 'owner-stranger', pgId: 'pg-other-owner', roomId: strangerRoomId, roomNumber: '901', bedNumber: 'Bed 1', status: 'vacant', monthlyRent: 9000, currentTenantId: null, currentTenantName: null });

  const regBase = {
    gender: 'male',
    occupation: 'Engineer',
    totalMembers: 1,
    currentAddress: 'Noida, UP',
    idProofType: 'Aadhaar Card',
    documentNumber: '123456789012',
    emergencyContact: '9999900001',
    advanceMethod: 'UPI',
    advanceTxnRef: 'UTR-ADV-INIT',
    advancePaymentDate: '2026-11-01',
    securityDepositMethod: 'UPI',
    securityDepositTxnRef: 'UTR-DEP-INIT',
    securityDepositPaymentDate: '2026-11-01',
    securityDepositRefundable: true,
    createTenantLogin: false
  };

  // Tenant A: PG1 Rm 101 Bed 1 (₹6,000 -> moves to ₹9,000 on 2026-12-16; Dec bill ALREADY generated)
  const b101_1 = r1Double.beds[0];
  const b101_2 = r1Double.beds[1];
  const tA = (await svc.registerPgTenantWithAllocation({
    ...regBase,
    pgId: pg1.id, roomId: r1Double.room.id, bedId: b101_1.id,
    name: 'Aman Higher', mobile: '9811100011', email: 'aman@gmail.com',
    foodPreference: 'With Food', advancePaidAmount: 6000, securityDepositAmount: 6000, securityDepositPaidAmount: 6000,
    moveInDate: '2026-11-01'
  })).tenant;

  // Tenant B: PG1 Rm 101 Bed 2 (₹6,000 -> moves to ₹5,000 on 2026-12-16; Dec bill NOT YET generated, Next-Bill Credit)
  const tB = (await svc.registerPgTenantWithAllocation({
    ...regBase,
    pgId: pg1.id, roomId: r1Double.room.id, bedId: b101_2.id,
    name: 'Bina Unbilled Credit', mobile: '9811100022', email: 'bina@gmail.com', documentNumber: '223456789012',
    foodPreference: 'With Food', advancePaidAmount: 6000, securityDepositAmount: 6000, securityDepositPaidAmount: 6000,
    moveInDate: '2026-11-01'
  })).tenant;

  // Tenant C: PG2 Rm 201 Bed 1 (₹9,000 -> moves to PG1 Triple Bed 2 ₹5,000 on 2026-12-16 with Refund; Dec unbilled)
  const tC = (await svc.registerPgTenantWithAllocation({
    ...regBase,
    pgId: pg2.id, roomId: r2Single.room.id, bedId: r2Single.beds[0].id,
    name: 'Chetan Refund', mobile: '9811100033', email: 'chetan@gmail.com', documentNumber: '323456789012',
    foodPreference: 'With Food', advancePaidAmount: 9000, securityDepositAmount: 8000, securityDepositPaidAmount: 8000,
    moveInDate: '2026-11-01'
  })).tenant;

  // Tenant F: PG1 Rm 103 Bed 3 (₹5,000 -> moves to ₹9,000 on 2026-12-16 with Dec already billed & DEFERRED pro-rata adjustment!)
  const tF = (await svc.registerPgTenantWithAllocation({
    ...regBase,
    pgId: pg1.id, roomId: r1Triple.room.id, bedId: r1Triple.beds[2].id,
    name: 'Farah DeferredAdj', mobile: '9811100066', email: 'farah@gmail.com', documentNumber: '623456789012',
    foodPreference: 'With Food', advancePaidAmount: 5000, securityDepositAmount: 5000, securityDepositPaidAmount: 5000,
    moveInDate: '2026-11-01'
  })).tenant;

  // Tenant G: Partially utilized advance before transfer (paid ₹4,500, ₹1,500 already utilized -> ₹3,000 available)
  const tG = (await svc.registerPgTenantWithAllocation({
    ...regBase,
    pgId: pg1.id, roomId: r1Quad.room.id, bedId: r1Quad.beds[0].id,
    name: 'Gaurav PartialAdv', mobile: '9811100077', email: 'gaurav@gmail.com', documentNumber: '723456789012',
    foodPreference: 'With Food', advancePaidAmount: 4500, securityDepositAmount: 5000, securityDepositPaidAmount: 5000,
    moveInDate: '2026-11-01'
  })).tenant;
  tG.advanceUtilizedAmount = 1500;

  // Historical Nov bill (partial unpaid ₹2,000) & historical Dec bill (₹6,000 + ₹2,000 prevDue = ₹8,000) for Aman
  const amanNovBill = await svc.generatePgBillForTenant({ pgId: pg1.id, pgTenantId: tA.id, billingMonth: '2026-11', billDate: '2026-11-01', dueDate: '2026-11-10' });
  await svc.recordPgBillPayment({ pgBillId: amanNovBill.id, amount: 4000, paymentMethod: 'Cash', paymentDate: '2026-11-05' });
  const amanDecBill = await svc.generatePgBillForTenant({ pgId: pg1.id, pgTenantId: tA.id, billingMonth: '2026-12', billDate: '2026-12-01', dueDate: '2026-12-10' });
  assert.equal(amanDecBill.currentRent, 6000);
  assert.equal(amanDecBill.previousDue, 2000);
  assert.equal(amanDecBill.totalPayable, 8000);

  // Also pre-generate Dec bill for Farah (₹5,000) to test immutable bill + pending transferAdjustmentApplied carried ONCE into Jan!
  const farahDecBill = await svc.generatePgBillForTenant({ pgId: pg1.id, pgTenantId: tF.id, billingMonth: '2026-12', billDate: '2026-12-01', dueDate: '2026-12-10' });
  assert.equal(farahDecBill.currentRent, 5000);

  // ---------------------------------------------------------------------------
  // Guard Tests: Occupied Bed & Cross-Owner Rejection
  // ---------------------------------------------------------------------------
  await assert.rejects(
    () => svc.executePgBedTransfer({ pgTenantId: tA.id, toPgId: pg1.id, toRoomId: r1Double.room.id, toBedId: b101_2.id, transferDate: '2026-12-16' }),
    /not vacant/
  );
  await assert.rejects(
    () => svc.executePgBedTransfer({ pgTenantId: tA.id, toPgId: pg1.id, toRoomId: r1Double.room.id, toBedId: b101_1.id, transferDate: '2026-12-16' }),
    /already allocated/
  );
  await assert.rejects(
    () => svc.executePgBedTransfer({ pgTenantId: tA.id, toPgId: 'pg-other-owner', toRoomId: strangerRoomId, toBedId: strangerBedId, transferDate: '2026-12-16' }),
    /Unauthorized/
  );
  await assert.rejects(
    () => svc.executePgBedTransfer({ pgTenantId: tA.id, ownerId: 'owner-stranger', toPgId: pg1.id, toRoomId: r1Single.room.id, toBedId: r1Single.beds[0].id, transferDate: '2026-12-16' }),
    /Unauthorized/
  );
  console.log('PASS [P6-Guards]: Occupied bed, same bed, and cross-owner transfers strictly rejected.');

  // ---------------------------------------------------------------------------
  // [P6-6,10,13] Higher Rent + Current Month Already Billed + Immediate UPI Settlement
  // ---------------------------------------------------------------------------
  const prevAman = svc.previewPgBedTransferSettlement({
    pgTenantId: tA.id,
    toPgId: pg1.id,
    toRoomId: r1Single.room.id,
    toBedId: r1Single.beds[0].id,
    toFoodPreference: 'With Food',
    transferDate: '2026-12-16'
  });
  assert.equal(prevAman.currentMonthAlreadyBilled, true);
  assert.equal(prevAman.proration.proratedDelta, 1548);
  assert.equal(prevAman.currentMonthProrationCharge, 1548);
  assert.equal(prevAman.advanceShortfall, 3000);
  assert.equal(prevAman.additionalAdvanceRequired, 4548); // ₹3,000 advance gap + ₹1,548 Dec pro-rata
  assert.equal(prevAman.rentEffectiveDate, '2026-12-16');

  // UPI without UTR must fail
  await assert.rejects(
    () => svc.executePgBedTransfer({
      pgTenantId: tA.id, toPgId: pg1.id, toRoomId: r1Single.room.id, toBedId: r1Single.beds[0].id,
      toFoodPreference: 'With Food', transferDate: '2026-12-16', additionalAdvanceCollected: 4548,
      paymentMethod: 'UPI', transactionReference: '  '
    }),
    /UTR is mandatory/
  );

  const trA = await svc.executePgBedTransfer({
    pgTenantId: tA.id,
    toPgId: pg1.id,
    toRoomId: r1Single.room.id,
    toBedId: r1Single.beds[0].id,
    toFoodPreference: 'With Food',
    transferDate: '2026-12-16',
    reason: 'Upgrade to Single Room',
    additionalAdvanceCollected: 4548,
    paymentMethod: 'UPI',
    transactionReference: '  UTR-TR-4548  ',
    idempotencyKey: 'idem-tr-aman-1'
  });

  // Duplicate submission blocked
  await assert.rejects(
    () => svc.executePgBedTransfer({
      pgTenantId: tA.id, toPgId: pg1.id, toRoomId: r1Single.room.id, toBedId: r1Single.beds[0].id,
      toFoodPreference: 'With Food', transferDate: '2026-12-16', additionalAdvanceCollected: 4548,
      paymentMethod: 'UPI', transactionReference: 'UTR-TR-4548', idempotencyKey: 'idem-tr-aman-1'
    }),
    /Duplicate transfer submission/
  );

  const oldBedA = svc.state.pgBeds.find(b => b.id === b101_1.id);
  const newBedA = svc.state.pgBeds.find(b => b.id === r1Single.beds[0].id);
  assert.equal(oldBedA.status, 'vacant');
  assert.equal(newBedA.status, 'occupied');
  assert.equal(newBedA.currentTenantId, tA.id);
  assert.equal(trA.transfer.rentEffectiveDate, '2026-12-16');
  assert.equal(trA.transfer.proration.proratedDelta, 1548);
  assert.equal(trA.adjustment.amount, 1548);
  assert.equal(trA.adjustment.status, 'settled'); // Paid immediately at transfer!
  assert.equal(trA.tenant.advancePaidAmount, 9000); // Only ₹3,000 went to Advance; ₹1,548 settled Dec pro-rata!
  assert.equal(trA.tenant.securityDepositPaidAmount, 6000); // Security deposit untouched!
  assert.equal(trA.transfer.documentNumber, undefined); // No ID proof exposure

  // [P6-13] Historical Dec bill MUST stay immutable at ₹6,000 + ₹2,000 = ₹8,000; Jan bill uses ₹9,000 + ₹8,000 prevDue = ₹17,000 (no double-charge of settled ₹1,548!)
  const decAfterA = svc.decorateAllPgBills(svc.state.pgBills).find(b => b.id === amanDecBill.id);
  assert.equal(decAfterA.currentRent, 6000);
  assert.equal(decAfterA.remainingAmount, 8000);
  const amanJanBill = await svc.generatePgBillForTenant({ pgId: pg1.id, pgTenantId: tA.id, billingMonth: '2027-01', billDate: '2027-01-01', dueDate: '2027-01-10' });
  assert.equal(amanJanBill.currentRent, 9000);
  assert.equal(amanJanBill.transferAdjustmentApplied, 0);
  assert.equal(amanJanBill.previousDue, 8000);
  assert.equal(amanJanBill.totalPayable, 17000);
  console.log('PASS [P6-6,10,13]: Billed-month upgrade collected ₹3,000 adv + ₹1,548 pro-rata via UPI; historical Dec bill immutable; Jan bill clean at ₹9k.');

  // ---------------------------------------------------------------------------
  // [P6-10,12] Billed Current Month with Deferred Pro-Rata Adjustment (applied ONCE on Jan bill)
  // ---------------------------------------------------------------------------
  // Farah moves ₹5,000 -> ₹9,000 on 2026-12-16 (Dec ₹5,000 already billed).
  // Proration delta: 15d @ 5k (2419) + 16d @ 9k (4645) = 7064 - 5000 = +₹2,064. Advance shortfall = ₹4,000.
  // Farah pays ONLY ₹4,000 advance gap now (Cash without reference), deferring ₹2,064 Dec pro-rata adjustment to Jan bill.
  const trF = await svc.executePgBedTransfer({
    pgTenantId: tF.id,
    toPgId: pg1.id,
    toRoomId: r1SingleB.room.id,
    toBedId: r1SingleB.beds[0].id,
    toFoodPreference: 'With Food',
    transferDate: '2026-12-16',
    additionalAdvanceCollected: 4000,
    paymentMethod: 'Cash',
    idempotencyKey: 'idem-tr-farah-1'
  });
  assert.equal(trF.adjustment.status, 'pending');
  assert.equal(trF.adjustment.amount, 2064);
  await svc.recordPgBillPayment({ pgBillId: farahDecBill.id, amount: 5000, paymentMethod: 'Cash', paymentDate: '2026-12-20' });
  const farahJanBill = await svc.generatePgBillForTenant({ pgId: pg1.id, pgTenantId: tF.id, billingMonth: '2027-01', billDate: '2027-01-01', dueDate: '2027-01-10' });
  assert.equal(farahJanBill.currentRent, 9000);
  assert.equal(farahJanBill.transferAdjustmentApplied, 2064);
  assert.equal(farahJanBill.totalPayable, 11064);
  const farahJanPdfHtml = pdf.buildPgMonthlyBillPdfHtml(farahJanBill, pg1, svc.state.pgSettings, []);
  assert.ok(farahJanPdfHtml.includes('Transfer Pro-Rata Rent Adjustment'));
  await svc.recordPgBillPayment({ pgBillId: farahJanBill.id, amount: 11064, paymentMethod: 'Cash', paymentDate: '2027-01-05' });

  // Repeated future billing & duplicate Jan billing MUST NOT duplicate ₹2,064 adjustment!
  await assert.rejects(() => svc.generatePgBillForTenant({ pgId: pg1.id, pgTenantId: tF.id, billingMonth: '2027-01' }), /already exists/);
  const farahFebBill = await svc.generatePgBillForTenant({ pgId: pg1.id, pgTenantId: tF.id, billingMonth: '2027-02', billDate: '2027-02-01', dueDate: '2027-02-10' });
  assert.equal(farahFebBill.currentRent, 9000);
  assert.equal(farahFebBill.transferAdjustmentApplied, 0);
  assert.equal(farahFebBill.totalPayable, 9000);
  console.log('PASS [P6-10,12]: Deferred billed-month adjustment (₹2,064) applied ONCE on Jan bill and never duplicated.');

  // ---------------------------------------------------------------------------
  // [P6-7,11,12] Lower Rent + Next-Bill Credit when Current Month NOT Yet Billed
  // ---------------------------------------------------------------------------
  // Bina (₹6,000, Dec unbilled) transfers on 2026-12-16 to PG1 Rm 103 Bed 1 (₹5,000).
  // Dec bill is unbilled, so transfer ONLY creates advance surplus credit = ₹1,000 (no double downgrade adjustment at transfer!).
  // When Dec bill is generated later, Dec bill directly uses multi-segment proration: 15d @ 6k (2903) + 16d @ 5k (2581) = ₹5,484!
  const prevBina = svc.previewPgBedTransferSettlement({
    pgTenantId: tB.id, toPgId: pg1.id, toRoomId: r1Triple.room.id, toBedId: r1Triple.beds[0].id,
    toFoodPreference: 'With Food', transferDate: '2026-12-16'
  });
  assert.equal(prevBina.currentMonthAlreadyBilled, false);
  assert.equal(prevBina.currentMonthProrationCredit, 0);
  assert.equal(prevBina.excessAdvanceAmount, 1000);

  const trB = await svc.executePgBedTransfer({
    pgTenantId: tB.id,
    toPgId: pg1.id,
    toRoomId: r1Triple.room.id,
    toBedId: r1Triple.beds[0].id,
    toFoodPreference: 'With Food',
    transferDate: '2026-12-16',
    settlementChoice: 'next_bill_credit',
    idempotencyKey: 'idem-tr-bina-1'
  });
  assert.equal(trB.credit.amount, 1000);
  assert.equal(trB.credit.status, 'available');

  // Generate Dec bill AFTER transfer: must bill prorated ₹5,484 directly (no duplication); ₹1,000 excess credit waits for NEXT month (Jan)!
  const binaDecBill = await svc.generatePgBillForTenant({ pgId: pg1.id, pgTenantId: tB.id, billingMonth: '2026-12', billDate: '2026-12-20', dueDate: '2026-12-25' });
  assert.equal(binaDecBill.currentRent, 5484);
  assert.ok(binaDecBill.prorationDetails);
  assert.equal(binaDecBill.prorationDetails.segments.length, 2);
  assert.equal(binaDecBill.prorationDetails.segments[0].days, 15);
  assert.equal(binaDecBill.prorationDetails.segments[1].days, 16);
  assert.equal(binaDecBill.advanceCreditApplied, 0);
  assert.equal(binaDecBill.totalPayable, 5484);
  const binaDecPdfHtml = pdf.buildPgMonthlyBillPdfHtml(binaDecBill, pg1, svc.state.pgSettings, []);
  assert.ok(binaDecPdfHtml.includes('Pro-rata Split'));
  await svc.recordPgBillPayment({ pgBillId: binaDecBill.id, amount: 5484, paymentMethod: 'Cash', paymentDate: '2026-12-22' });

  // Jan bill uses full new rent ₹5,000 and applies the ₹1,000 next-month credit ONCE -> ₹4,000 net payable!
  const binaJanBill = await svc.generatePgBillForTenant({ pgId: pg1.id, pgTenantId: tB.id, billingMonth: '2027-01', billDate: '2027-01-01', dueDate: '2027-01-10' });
  assert.equal(binaJanBill.currentRent, 5000);
  assert.equal(binaJanBill.advanceCreditApplied, 1000);
  assert.equal(binaJanBill.totalPayable, 4000);
  const binaJanPdfHtml = pdf.buildPgMonthlyBillPdfHtml(binaJanBill, pg1, svc.state.pgSettings, []);
  assert.ok(binaJanPdfHtml.includes('Transfer Advance Credit Adjusted'));
  await svc.recordPgBillPayment({ pgBillId: binaJanBill.id, amount: 4000, paymentMethod: 'Cash', paymentDate: '2027-01-05' });

  // Feb bill uses ₹5,000 and MUST NOT reuse the already-applied ₹1,000 credit!
  const binaFebBill = await svc.generatePgBillForTenant({ pgId: pg1.id, pgTenantId: tB.id, billingMonth: '2027-02', billDate: '2027-02-01', dueDate: '2027-02-10' });
  assert.equal(binaFebBill.currentRent, 5000);
  assert.equal(binaFebBill.advanceCreditApplied, 0);
  assert.equal(binaFebBill.totalPayable, 5000);
  console.log('PASS [P6-7,11,12]: Unbilled Dec integrated pro-rata ₹5,484 without duplication; Jan applied ₹1k credit ONCE -> ₹4k; Feb clean at ₹5k.');

  // ---------------------------------------------------------------------------
  // [P6-8,14] Cross-PG Transfer (PG2 -> PG1) Lower Rent (₹9k -> ₹5k) + Refund
  // ---------------------------------------------------------------------------
  const trC = await svc.executePgBedTransfer({
    pgTenantId: tC.id,
    toPgId: pg1.id,
    toRoomId: r1Triple.room.id,
    toBedId: r1Triple.beds[1].id,
    toFoodPreference: 'With Food',
    transferDate: '2026-12-16',
    settlementChoice: 'refund',
    refundAmount: 4000,
    paymentMethod: 'Bank Transfer',
    transactionReference: 'NEFT-REF-4000',
    idempotencyKey: 'idem-tr-chetan-1'
  });
  assert.equal(trC.transfer.isCrossPg, true);
  assert.equal(trC.transfer.fromPgId, pg2.id);
  assert.equal(trC.transfer.toPgId, pg1.id);
  assert.equal(trC.transfer.refundAmount, 4000);
  assert.equal(trC.tenant.advancePaidAmount, 5000);
  assert.equal(trC.tenant.securityDepositPaidAmount, 8000); // Security deposit strictly untouched!
  const snapAll = rep.computePgReportsSnapshot({ pgId: 'all', periodMode: 'all' }, null, { ownerId: 'owner-p6', isDemo: true });
  assert.equal(snapAll.occupancyAnalytics.pgWise.length, 2); // Isolates owner-p6 from owner-stranger
  const chetanAdvRow = snapAll.advanceRentReport.rows.find(r => r.pgTenantId === tC.id);
  assert.equal(chetanAdvRow.remainingAdvanceBalance, 5000);
  console.log('PASS [P6-8,14]: Cross-PG transfer + ₹4,000 Bank Transfer refund recorded; security deposit untouched.');

  // ---------------------------------------------------------------------------
  // [P6-9] Partially Utilized Advance Before Transfer
  // ---------------------------------------------------------------------------
  // Gaurav paid ₹4,500 advance, ₹1,500 already utilized -> ₹3,000 available.
  // Moving from Quad (₹4,500) to PG2 Triple (₹5,000) requires ₹2,000 additional advance, NOT ₹500!
  const advLedgerG = svc.computeTenantAdvanceLedger(tG.id);
  assert.equal(advLedgerG.existingAdvanceLedgerBalance, 4500);
  assert.equal(advLedgerG.advanceUtilized, 1500);
  assert.equal(advLedgerG.availableAdvanceBalance, 3000);

  const prevG = svc.previewPgBedTransferSettlement({
    pgTenantId: tG.id, toPgId: pg2.id, toRoomId: r2Triple.room.id, toBedId: r2Triple.beds[0].id,
    toFoodPreference: 'With Food', transferDate: '2026-12-16'
  });
  assert.equal(prevG.availableAdvanceBalance, 3000);
  assert.equal(prevG.requiredAdvanceBalance, 5000);
  assert.equal(prevG.additionalAdvanceRequired, 2000);
  assert.equal(prevG.excessAdvanceAmount, 0);
  const trG = await svc.executePgBedTransfer({
    pgTenantId: tG.id,
    toPgId: pg2.id,
    toRoomId: r2Triple.room.id,
    toBedId: r2Triple.beds[0].id,
    toFoodPreference: 'With Food',
    transferDate: '2026-12-16',
    additionalAdvanceCollected: 2000,
    paymentMethod: 'Cash',
    idempotencyKey: 'idem-tr-gaurav-1'
  });
  assert.equal(svc.computeTenantAdvanceLedger(tG.id).availableAdvanceBalance, 5000);
  assert.equal(trG.transfer.advanceUtilizedAtTransfer, 1500);
  console.log('PASS [P6-9]: Partially utilized advance (₹4.5k paid - ₹1.5k utilized = ₹3k available) handled accurately.');

  // ---------------------------------------------------------------------------
  // [P6-14b] Concurrent Bed Allocation Conflict Test (Cross-PG)
  // ---------------------------------------------------------------------------
  const raceBed = r1Quad.beds[1];
  const tD = (await svc.registerPgTenantWithAllocation({
    ...regBase, pgId: pg2.id, roomId: r2DoubleSwap.room.id, bedId: r2DoubleSwap.beds[0].id,
    name: 'Dev Race', mobile: '9811100044', email: 'dev@gmail.com', documentNumber: '423456789012',
    foodPreference: 'Without Food', advancePaidAmount: 4000, securityDepositAmount: 5000, securityDepositPaidAmount: 5000
  })).tenant;
  const tE = (await svc.registerPgTenantWithAllocation({
    ...regBase, pgId: pg2.id, roomId: r2DoubleSwap.room.id, bedId: r2DoubleSwap.beds[1].id,
    name: 'Esha Race', mobile: '9811100055', email: 'esha@gmail.com', documentNumber: '523456789012',
    foodPreference: 'Without Food', advancePaidAmount: 4000, securityDepositAmount: 5000, securityDepositPaidAmount: 5000
  })).tenant;

  const raceResults = await Promise.allSettled([
    svc.executePgBedTransfer({ pgTenantId: tD.id, toPgId: pg1.id, toRoomId: r1Quad.room.id, toBedId: raceBed.id, toFoodPreference: 'Without Food', transferDate: '2026-12-20', settlementChoice: 'next_bill_credit', idempotencyKey: 'race-d' }),
    svc.executePgBedTransfer({ pgTenantId: tE.id, toPgId: pg1.id, toRoomId: r1Quad.room.id, toBedId: raceBed.id, toFoodPreference: 'Without Food', transferDate: '2026-12-20', settlementChoice: 'next_bill_credit', idempotencyKey: 'race-e' })
  ]);
  assert.equal(raceResults.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(raceResults.filter(r => r.status === 'rejected').length, 1);
  console.log('PASS [P6-14]: Concurrent cross-PG race resolved atomically (1 fulfilled, 1 rejected).');

  // ---------------------------------------------------------------------------
  // [P6-15] Firestore Rules Verification (Both Landlord & Tenant Rules Files)
  // ---------------------------------------------------------------------------
  for (const rel of ['Rentora Landload/firestore.rules', 'RentoraTenant/firestore.rules']) {
    const rulesTxt = fs.readFileSync(path.resolve(webRoot, '..', rel), 'utf8');
    assert.ok(rulesTxt.includes('match /pg_transfers/{transferId}'), `${rel} missing pg_transfers rules`);
    assert.ok(rulesTxt.includes('match /pg_advance_credits/{creditId}'), `${rel} missing pg_advance_credits rules`);
    assert.ok(rulesTxt.includes('match /pg_transfer_adjustments/{adjId}'), `${rel} missing pg_transfer_adjustments rules`);
    assert.ok(rulesTxt.includes('match /pg_financial_ledger/{entryId}'), `${rel} missing pg_financial_ledger rules`);
  }
  console.log('PASS [P6-15]: Owner-isolated Firestore rules verified in both Landlord and Tenant rules files.');

  console.log('\nALL PG PHASE 6 SAME-DAY PRO-RATA BED TRANSFER & SETTLEMENT TESTS PASSED (15/15 SECTIONS VERIFIED)!');
})();
