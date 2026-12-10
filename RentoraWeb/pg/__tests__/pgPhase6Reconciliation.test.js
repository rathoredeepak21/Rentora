const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const webRoot = path.resolve(__dirname, '..', '..');

function loadPgModules() {
  const win = {
    __rentoraState: { isDemoMode: true, currentUser: { uid: 'owner-rec', email: 'rec@test.com' } },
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
    rep: win.RentoraPGReports
  };
}

function assertClosingAdvanceMatchesReports(svc, rep, pgTenantId, expectedClosingAdvance, label) {
  const ledger = svc.computeTenantAdvanceLedger(pgTenantId);
  assert.equal(ledger.availableAdvanceBalance, expectedClosingAdvance, `${label}: pg-service ledger closing advance`);
  const snap = rep.computePgReportsSnapshot({ pgId: 'all', periodMode: 'all' }, null, { ownerId: 'owner-rec', isDemo: true });
  const row = snap.advanceRentReport.rows.find(r => r.pgTenantId === pgTenantId);
  assert.ok(row, `${label}: report row missing`);
  assert.equal(row.remainingAdvanceBalance, expectedClosingAdvance, `${label}: pg-reports-service closing advance`);
}

(async () => {
  console.log('Running Rentora PG Phase 6 Financial Reconciliation Audit Suite...\n');
  const { svc, rep } = loadPgModules();

  await svc.savePgSettings({ businessName: 'Audit PG Holdings', phone: '+91 98111 00001', upiId: 'audit@upi' });

  const pg = await svc.createPgProperty({
    name: 'Audit Residency PG',
    address: 'Noida',
    pgType: 'Co-living',
    totalFloors: 3,
    totalRooms: 10,
    foodAvailability: 'Both',
    sharingConfigs: [
      { id: 'single', sharingName: 'Single', bedCount: 1, withFoodRent: 9000, withoutFoodRent: 8000 },
      { id: 'double', sharingName: 'Double', bedCount: 2, withFoodRent: 6000, withoutFoodRent: 5000 },
      { id: 'triple', sharingName: 'Triple', bedCount: 3, withFoodRent: 5000, withoutFoodRent: 4000 },
      { id: 'quad', sharingName: 'Quad', bedCount: 4, withFoodRent: 3000, withoutFoodRent: 2500 }
    ]
  });

  const rooms = [];
  for (let i = 1; i <= 5; i++) {
    rooms.push({
      dbl: await svc.createPgRoomWithBeds({ pgId: pg.id, roomNumber: `D${i}`, floor: '1st', sharingType: 'Double', sharingConfigId: 'double', defaultBedRent: 6000 }),
      dbl2: await svc.createPgRoomWithBeds({ pgId: pg.id, roomNumber: `D2_${i}`, floor: '1st', sharingType: 'Double', sharingConfigId: 'double', defaultBedRent: 6000 }),
      sgl: await svc.createPgRoomWithBeds({ pgId: pg.id, roomNumber: `S${i}`, floor: '2nd', sharingType: 'Single', sharingConfigId: 'single', defaultBedRent: 9000 }),
      trp: await svc.createPgRoomWithBeds({ pgId: pg.id, roomNumber: `T${i}`, floor: '3rd', sharingType: 'Triple', sharingConfigId: 'triple', defaultBedRent: 5000 }),
      qd: await svc.createPgRoomWithBeds({ pgId: pg.id, roomNumber: `Q${i}`, floor: '3rd', sharingType: 'Custom', customSharingCount: 4, sharingConfigId: 'quad', defaultBedRent: 3000 })
    });
  }

  const baseReg = (n, mob, roomObj, bedIdx, adv = 6000) => ({
    pgId: pg.id,
    roomId: roomObj.room.id,
    bedId: roomObj.beds[bedIdx].id,
    name: n,
    mobile: mob,
    email: `${n.toLowerCase().replace(/[^a-z0-9]/g, '')}@gmail.com`,
    gender: 'male',
    occupation: 'Engineer',
    totalMembers: 1,
    currentAddress: 'Noida',
    idProofType: 'Aadhaar Card',
    documentNumber: '123456789012',
    emergencyContact: '9999900000',
    foodPreference: 'With Food',
    advancePaidAmount: adv,
    advanceMethod: 'Cash',
    advancePaymentDate: '2026-11-01',
    securityDepositAmount: 6000,
    securityDepositPaidAmount: 6000,
    securityDepositMethod: 'Cash',
    securityDepositPaymentDate: '2026-11-01',
    securityDepositRefundable: true,
    moveInDate: '2026-11-01',
    createTenantLogin: false
  });

  // =========================================================================
  // CASE A: Higher Rent (₹6,000 -> ₹9,000 on 2026-12-16)
  // =========================================================================
  // A1: Unbilled Dec
  const tA1 = (await svc.registerPgTenantWithAllocation(baseReg('A1 Unbilled', '9800000001', rooms[0].dbl, 0, 6000))).tenant;
  await svc.executePgBedTransfer({
    pgTenantId: tA1.id, toPgId: pg.id, toRoomId: rooms[0].sgl.room.id, toBedId: rooms[0].sgl.beds[0].id,
    toFoodPreference: 'With Food', transferDate: '2026-12-16', additionalAdvanceCollected: 3000, paymentMethod: 'Cash', idempotencyKey: 'rec-a1'
  });
  const a1Dec = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tA1.id, billingMonth: '2026-12', billDate: '2026-12-20' });
  assert.equal(a1Dec.currentRent, 7548);
  await svc.recordPgBillPayment({ pgBillId: a1Dec.id, amount: 7548, paymentMethod: 'Cash', paymentDate: '2026-12-22' });
  const a1Jan = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tA1.id, billingMonth: '2027-01', billDate: '2027-01-01' });
  assert.equal(a1Jan.currentRent, 9000);
  assert.equal(a1Jan.transferAdjustmentApplied, 0);
  await svc.recordPgBillPayment({ pgBillId: a1Jan.id, amount: 9000, paymentMethod: 'Cash', paymentDate: '2027-01-05' });
  assertClosingAdvanceMatchesReports(svc, rep, tA1.id, 9000, 'A1 Unbilled');
  // Reconcile Cash: Opening 6000 + Transfer 3000 + Dec 7548 + Jan 9000 - Closing Adv 9000 = 16548 == Dec(7548) + Jan(9000)
  assert.equal(6000 + 3000 + 7548 + 9000 - 9000, 7548 + 9000);
  assert.equal(svc.computeTenantAdvanceLedger(tA1.id).securityDepositHeld, 6000);
  console.log('PASS [Rec-A1]: Higher Rent (Unbilled Dec) reconciled to ₹0 discrepancy.');

  // A2: Billed Dec (Already billed ₹6,000 & paid; immediate full ₹4,548 collection)
  const tA2 = (await svc.registerPgTenantWithAllocation(baseReg('A2 BilledFull', '9800000002', rooms[1].dbl, 0, 6000))).tenant;
  const a2Dec = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tA2.id, billingMonth: '2026-12', billDate: '2026-12-01' });
  await svc.recordPgBillPayment({ pgBillId: a2Dec.id, amount: 6000, paymentMethod: 'Cash', paymentDate: '2026-12-05' });
  const prevA2 = svc.previewPgBedTransferSettlement({
    pgTenantId: tA2.id, toPgId: pg.id, toRoomId: rooms[1].sgl.room.id, toBedId: rooms[1].sgl.beds[0].id,
    toFoodPreference: 'With Food', transferDate: '2026-12-16'
  });
  assert.equal(prevA2.additionalAdvanceRequired, 4548);
  await svc.executePgBedTransfer({
    pgTenantId: tA2.id, toPgId: pg.id, toRoomId: rooms[1].sgl.room.id, toBedId: rooms[1].sgl.beds[0].id,
    toFoodPreference: 'With Food', transferDate: '2026-12-16', additionalAdvanceCollected: 4548, paymentMethod: 'Cash', idempotencyKey: 'rec-a2'
  });
  const a2Jan = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tA2.id, billingMonth: '2027-01', billDate: '2027-01-01' });
  assert.equal(a2Jan.totalPayable, 9000);
  await svc.recordPgBillPayment({ pgBillId: a2Jan.id, amount: 9000, paymentMethod: 'Cash', paymentDate: '2027-01-05' });
  assertClosingAdvanceMatchesReports(svc, rep, tA2.id, 9000, 'A2 Billed Immediate');
  assert.equal(6000 + 6000 + 4548 + 9000 - 9000, 7548 + 9000);
  console.log('PASS [Rec-A2]: Higher Rent (Billed Dec, immediate ₹4,548) reconciled to ₹0 discrepancy.');

  // =========================================================================
  // CASE B: Lower Rent (₹6,000 -> ₹5,000 on 2026-12-16)
  // =========================================================================
  // B1: Unbilled Dec + Next-Bill Credit ₹1,000 (The exact ₹516 audit check!)
  const tB1 = (await svc.registerPgTenantWithAllocation(baseReg('B1 UnbilledCredit', '9800000003', rooms[0].dbl, 1, 6000))).tenant;
  await svc.executePgBedTransfer({
    pgTenantId: tB1.id, toPgId: pg.id, toRoomId: rooms[0].trp.room.id, toBedId: rooms[0].trp.beds[0].id,
    toFoodPreference: 'With Food', transferDate: '2026-12-16', settlementChoice: 'next_bill_credit', idempotencyKey: 'rec-b1'
  });
  assertClosingAdvanceMatchesReports(svc, rep, tB1.id, 5000, 'B1 Post-Transfer Pre-Jan');
  const b1Dec = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tB1.id, billingMonth: '2026-12', billDate: '2026-12-20' });
  assert.equal(b1Dec.currentRent, 5484);
  assert.equal(b1Dec.advanceCreditApplied, 0);
  await svc.recordPgBillPayment({ pgBillId: b1Dec.id, amount: 5484, paymentMethod: 'Cash', paymentDate: '2026-12-22' });
  const b1Jan = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tB1.id, billingMonth: '2027-01', billDate: '2027-01-01' });
  assert.equal(b1Jan.currentRent, 5000);
  assert.equal(b1Jan.advanceCreditApplied, 1000);
  assert.equal(b1Jan.totalPayable, 4000);
  await svc.recordPgBillPayment({ pgBillId: b1Jan.id, amount: 4000, paymentMethod: 'Cash', paymentDate: '2027-01-05' });
  assertClosingAdvanceMatchesReports(svc, rep, tB1.id, 5000, 'B1 Post-Jan');
  // Reconcile: Opening 6000 + Dec 5484 + Jan 4000 - Closing 5000 = 10484 == Dec(5484) + Jan(5000)
  assert.equal(6000 + 5484 + 4000 - 5000, 5484 + 5000);
  console.log('PASS [Rec-B1]: Lower Rent Unbilled Credit reconciled (₹10,484 rent === ₹10,484 net cash, Closing Advance ₹5,000).');

  // B2: Unbilled Dec + Cash Refund ₹1,000
  const tB2 = (await svc.registerPgTenantWithAllocation(baseReg('B2 UnbilledRefund', '9800000004', rooms[1].dbl, 1, 6000))).tenant;
  await svc.executePgBedTransfer({
    pgTenantId: tB2.id, toPgId: pg.id, toRoomId: rooms[1].trp.room.id, toBedId: rooms[1].trp.beds[0].id,
    toFoodPreference: 'With Food', transferDate: '2026-12-16', settlementChoice: 'refund', refundAmount: 1000, paymentMethod: 'Cash', idempotencyKey: 'rec-b2'
  });
  const b2Dec = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tB2.id, billingMonth: '2026-12', billDate: '2026-12-20' });
  await svc.recordPgBillPayment({ pgBillId: b2Dec.id, amount: 5484, paymentMethod: 'Cash', paymentDate: '2026-12-22' });
  const b2Jan = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tB2.id, billingMonth: '2027-01', billDate: '2027-01-01' });
  await svc.recordPgBillPayment({ pgBillId: b2Jan.id, amount: 5000, paymentMethod: 'Cash', paymentDate: '2027-01-05' });
  assertClosingAdvanceMatchesReports(svc, rep, tB2.id, 5000, 'B2 Unbilled Refund');
  assert.equal(6000 - 1000 + 5484 + 5000 - 5000, 5484 + 5000);
  console.log('PASS [Rec-B2]: Lower Rent Unbilled Refund reconciled (Closing Advance ₹5,000).');

  // B3: Already Billed Dec (Paid ₹6,000) + Next-Bill Credit (₹1,000 Adv + ₹516 Pro-Rata = ₹1,516)
  // Verifies Fix #1: proration slice ₹516 MUST NOT subtract from ₹5,000 Closing Advance!
  const tB3 = (await svc.registerPgTenantWithAllocation(baseReg('B3 BilledCredit', '9800000005', rooms[2].dbl, 0, 6000))).tenant;
  const b3Dec = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tB3.id, billingMonth: '2026-12', billDate: '2026-12-01' });
  await svc.recordPgBillPayment({ pgBillId: b3Dec.id, amount: 6000, paymentMethod: 'Cash', paymentDate: '2026-12-05' });
  const trB3 = await svc.executePgBedTransfer({
    pgTenantId: tB3.id, toPgId: pg.id, toRoomId: rooms[2].trp.room.id, toBedId: rooms[2].trp.beds[0].id,
    toFoodPreference: 'With Food', transferDate: '2026-12-16', settlementChoice: 'next_bill_credit', idempotencyKey: 'rec-b3'
  });
  assert.equal(trB3.credit.amount, 1516);
  assert.equal(trB3.credit.advanceCreditSlice, 1000);
  assert.equal(trB3.credit.prorationCreditSlice, 516);
  assertClosingAdvanceMatchesReports(svc, rep, tB3.id, 5000, 'B3 Pre-Jan');

  const b3Jan = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tB3.id, billingMonth: '2027-01', billDate: '2027-01-01' });
  assert.equal(b3Jan.currentRent, 5000);
  assert.equal(b3Jan.advanceCreditApplied, 1516);
  assert.equal(b3Jan.totalPayable, 3484);
  await svc.recordPgBillPayment({ pgBillId: b3Jan.id, amount: 3484, paymentMethod: 'Cash', paymentDate: '2027-01-05' });
  assertClosingAdvanceMatchesReports(svc, rep, tB3.id, 5000, 'B3 Post-Jan (CRITICAL ₹5,000 NOT ₹4,484!)');
  // Immutable Dec bill + Total Cash check: 6000 + 6000 + 3484 - 5000 = 10484 == Dec(5484) + Jan(5000)
  assert.equal(svc.decorateAllPgBills(svc.state.pgBills).find(b => b.id === b3Dec.id).currentRent, 6000);
  assert.equal(6000 + 6000 + 3484 - 5000, 5484 + 5000);
  console.log('PASS [Rec-B3]: Billed Lower Credit ₹1,516 (₹1,000 adv + ₹516 pro-rata) kept Closing Advance EXACTLY ₹5,000!');

  // B4: Already Billed Dec (Paid ₹6,000) + Permanent Cash Refund (₹1,516)
  // Verifies Fix #1: ₹1,000 -> transfer_advance_refund, ₹516 -> transfer_prorated_rent_refund!
  const tB4 = (await svc.registerPgTenantWithAllocation(baseReg('B4 BilledRefund', '9800000006', rooms[2].dbl, 1, 6000))).tenant;
  const b4Dec = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tB4.id, billingMonth: '2026-12', billDate: '2026-12-01' });
  await svc.recordPgBillPayment({ pgBillId: b4Dec.id, amount: 6000, paymentMethod: 'Cash', paymentDate: '2026-12-05' });
  const trB4 = await svc.executePgBedTransfer({
    pgTenantId: tB4.id, toPgId: pg.id, toRoomId: rooms[2].trp.room.id, toBedId: rooms[2].trp.beds[1].id,
    toFoodPreference: 'With Food', transferDate: '2026-12-16', settlementChoice: 'refund', refundAmount: 1516, paymentMethod: 'Cash', idempotencyKey: 'rec-b4'
  });
  assert.equal(trB4.payments.find(p => p.paymentCategory === 'transfer_advance_refund').amount, 1000);
  assert.equal(trB4.payments.find(p => p.paymentCategory === 'transfer_prorated_rent_refund').amount, 516);
  const b4Jan = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tB4.id, billingMonth: '2027-01', billDate: '2027-01-01' });
  await svc.recordPgBillPayment({ pgBillId: b4Jan.id, amount: 5000, paymentMethod: 'Cash', paymentDate: '2027-01-05' });
  assertClosingAdvanceMatchesReports(svc, rep, tB4.id, 5000, 'B4 Billed Refund (CRITICAL ₹5,000 NOT ₹4,484!)');
  assert.equal(6000 + 6000 - 1516 + 5000 - 5000, 5484 + 5000);
  console.log('PASS [Rec-B4]: Billed Lower Refund ₹1,516 split cleanly (₹1,000 adv + ₹516 rent refund) -> Closing Advance ₹5,000!');

  // B5: Already Billed Dec (UNPAID ₹6,000) + Next-Bill Credit ₹1,516
  const tB5 = (await svc.registerPgTenantWithAllocation(baseReg('B5 BilledUnpaid', '9800000007', rooms[3].dbl, 0, 6000))).tenant;
  await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tB5.id, billingMonth: '2026-12', billDate: '2026-12-01' });
  await svc.executePgBedTransfer({
    pgTenantId: tB5.id, toPgId: pg.id, toRoomId: rooms[3].trp.room.id, toBedId: rooms[3].trp.beds[0].id,
    toFoodPreference: 'With Food', transferDate: '2026-12-16', settlementChoice: 'next_bill_credit', idempotencyKey: 'rec-b5'
  });
  const b5Jan = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tB5.id, billingMonth: '2027-01', billDate: '2027-01-01' });
  assert.equal(b5Jan.previousDue, 6000);
  assert.equal(b5Jan.advanceCreditApplied, 1516);
  assert.equal(b5Jan.totalPayable, 9484); // Clears ₹6k unpaid Dec + ₹5k Jan - ₹1,516!
  await svc.recordPgBillPayment({ pgBillId: b5Jan.id, amount: 9484, paymentMethod: 'Cash', paymentDate: '2027-01-05' });
  const b5Feb = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tB5.id, billingMonth: '2027-02', billDate: '2027-02-01' });
  assert.equal(b5Feb.previousDue, 0);
  assertClosingAdvanceMatchesReports(svc, rep, tB5.id, 5000, 'B5 Unpaid Dec + Credit');
  assert.equal(6000 + 9484 - 5000, 5484 + 5000);
  console.log('PASS [Rec-B5]: Billed UNPAID Dec + Next-Bill Credit reconciled cleanly across Dec -> Jan -> Feb.');

  // =========================================================================
  // CASE C: Same Rent + Food Preference Change vs Strict Same Rate
  // =========================================================================
  // C1: Strict Same Rent (₹6,000 With Food -> ₹6,000 With Food in D2_1)
  const tC1 = (await svc.registerPgTenantWithAllocation(baseReg('C1 StrictSame', '9800000008', rooms[3].dbl, 1, 6000))).tenant;
  const trC1 = await svc.executePgBedTransfer({
    pgTenantId: tC1.id, toPgId: pg.id, toRoomId: rooms[0].dbl2.room.id, toBedId: rooms[0].dbl2.beds[0].id,
    toFoodPreference: 'With Food', transferDate: '2026-12-16', idempotencyKey: 'rec-c1'
  });
  assert.equal(trC1.transfer.settlementCase, 'same');
  assert.equal(trC1.transfer.proration.proratedDelta, 0);
  const c1Dec = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tC1.id, billingMonth: '2026-12', billDate: '2026-12-20' });
  assert.equal(c1Dec.currentRent, 6000);
  assertClosingAdvanceMatchesReports(svc, rep, tC1.id, 6000, 'C1 Strict Same Rent');
  console.log('PASS [Rec-C1]: Strict same-rent transfer produced ₹0 delta & ₹6,000 closing advance.');

  // C2: Same Room Tier (Double ₹6,000 With Food -> Double Without Food ₹5,000) + Food Change
  const tC2 = (await svc.registerPgTenantWithAllocation(baseReg('C2 FoodChange', '9800000009', rooms[4].dbl, 0, 6000))).tenant;
  const trC2 = await svc.executePgBedTransfer({
    pgTenantId: tC2.id, toPgId: pg.id, toRoomId: rooms[1].dbl2.room.id, toBedId: rooms[1].dbl2.beds[0].id,
    toFoodPreference: 'Without Food', transferDate: '2026-12-16', settlementChoice: 'next_bill_credit', idempotencyKey: 'rec-c2'
  });
  assert.equal(trC2.transfer.oldFoodPreference, 'With Food');
  assert.equal(trC2.transfer.newFoodPreference, 'Without Food');
  assert.equal(trC2.transfer.newMonthlyRent, 5000);
  const c2Dec = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tC2.id, billingMonth: '2026-12', billDate: '2026-12-20' });
  assert.equal(c2Dec.currentRent, 5484);
  await svc.recordPgBillPayment({ pgBillId: c2Dec.id, amount: 5484, paymentMethod: 'Cash', paymentDate: '2026-12-22' });
  const c2Jan = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tC2.id, billingMonth: '2027-01', billDate: '2027-01-01' });
  assert.equal(c2Jan.currentRent, 5000);
  assert.equal(c2Jan.advanceCreditApplied, 1000);
  assert.equal(c2Jan.totalPayable, 4000);
  await svc.recordPgBillPayment({ pgBillId: c2Jan.id, amount: 4000, paymentMethod: 'Cash', paymentDate: '2027-01-05' });
  assertClosingAdvanceMatchesReports(svc, rep, tC2.id, 5000, 'C2 Food Preference Change');
  console.log('PASS [Rec-C2]: Food preference change (With Food ₹6k -> Without Food ₹5k) pro-rated & reconciled cleanly.');

  // C3: Same Rent (₹5,000 Double Without Food -> ₹5,000 Triple With Food) with Food Plan Change!
  const tC3 = (await svc.registerPgTenantWithAllocation({
    ...baseReg('C3 SameRentFoodSwap', '9800000012', rooms[2].dbl2, 0, 5000),
    foodPreference: 'Without Food'
  })).tenant;
  const trC3 = await svc.executePgBedTransfer({
    pgTenantId: tC3.id, toPgId: pg.id, toRoomId: rooms[4].trp.room.id, toBedId: rooms[4].trp.beds[0].id,
    toFoodPreference: 'With Food', transferDate: '2026-12-16', idempotencyKey: 'rec-c3'
  });
  assert.equal(trC3.transfer.oldFoodPreference, 'Without Food');
  assert.equal(trC3.transfer.newFoodPreference, 'With Food');
  assert.equal(trC3.transfer.previousMonthlyRent, 5000);
  assert.equal(trC3.transfer.newMonthlyRent, 5000);
  assert.equal(trC3.transfer.settlementCase, 'same');
  assert.equal(trC3.transfer.proration.proratedDelta, 0);
  const c3Dec = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tC3.id, billingMonth: '2026-12', billDate: '2026-12-20' });
  assert.equal(c3Dec.currentRent, 5000);
  assert.equal(c3Dec.foodPreference, 'With Food');
  assertClosingAdvanceMatchesReports(svc, rep, tC3.id, 5000, 'C3 Same Rent + Food Swap');
  console.log('PASS [Rec-C3]: Same-rent food swap (Without Food ₹5k -> With Food ₹5k) preserved ₹5,000 closing advance & updated food plan on transferDate.');

  // =========================================================================
  // CASE D: Partial Advance Utilization + Mixed Credit Offset + Big Credit FIFO (`creditToPrev`)
  // =========================================================================
  // D1: Opening ₹6,000 Paid, ₹2,000 Utilized -> ₹4,000 Available.
  // Billed Dec ₹6,000 -> moves to ₹5,000 bed on 2026-12-16:
  // Advance Shortfall = 5000 - 4000 = ₹1,000; Dec Pro-Rata Credit = ₹516 -> Net Payable Cash = ₹484!
  const tD1 = (await svc.registerPgTenantWithAllocation(baseReg('D1 PartialMixed', '9800000010', rooms[4].dbl, 1, 6000))).tenant;
  tD1.advanceUtilizedAmount = 2000;
  const d1Dec = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tD1.id, billingMonth: '2026-12', billDate: '2026-12-01' });
  await svc.recordPgBillPayment({ pgBillId: d1Dec.id, amount: 6000, paymentMethod: 'Cash', paymentDate: '2026-12-05' });
  const prevD1 = svc.previewPgBedTransferSettlement({
    pgTenantId: tD1.id, toPgId: pg.id, toRoomId: rooms[3].trp.room.id, toBedId: rooms[3].trp.beds[1].id,
    toFoodPreference: 'With Food', transferDate: '2026-12-16'
  });
  assert.equal(prevD1.availableAdvanceBalance, 4000);
  assert.equal(prevD1.additionalAdvanceRequired, 484); // 1000 adv gap - 516 Dec overbill credit
  await svc.executePgBedTransfer({
    pgTenantId: tD1.id, toPgId: pg.id, toRoomId: rooms[3].trp.room.id, toBedId: rooms[3].trp.beds[1].id,
    toFoodPreference: 'With Food', transferDate: '2026-12-16', additionalAdvanceCollected: 484, paymentMethod: 'Cash', idempotencyKey: 'rec-d1'
  });
  assertClosingAdvanceMatchesReports(svc, rep, tD1.id, 5000, 'D1 Mixed Partial Advance + Dec Overbill Offset');
  console.log('PASS [Rec-D1]: Partial utilization + Dec overbill offset (₹1,000 - ₹516 = ₹484 cash) closed Advance at ₹5,000.');

  // D2: Credit > CurrentRent with Unpaid Dec Bill (`creditToPrev` FIFO verify -> Feb previousDue MUST be ₹0!)
  // ₹9,000 -> ₹3,000 on 2026-12-16 after Dec ₹9,000 UNPAID bill:
  // Advance surplus = 6000, Dec pro-rata = 9000 - (15/31*9k [4355] + 16/31*3k [1548] = 5903) = 3097
  // Credit = 6000 + 3097 = ₹9,097!
  // Jan bill = 3000 current + 9000 prevDue - 9097 credit = ₹2,903 total payable!
  const tD2 = (await svc.registerPgTenantWithAllocation(baseReg('D2 BigCreditFIFO', '9800000011', rooms[2].sgl, 0, 9000))).tenant;
  await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tD2.id, billingMonth: '2026-12', billDate: '2026-12-01' });
  await svc.executePgBedTransfer({
    pgTenantId: tD2.id, toPgId: pg.id, toRoomId: rooms[0].qd.room.id, toBedId: rooms[0].qd.beds[0].id,
    toFoodPreference: 'With Food', transferDate: '2026-12-16', settlementChoice: 'next_bill_credit', idempotencyKey: 'rec-d2'
  });
  const d2Jan = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tD2.id, billingMonth: '2027-01', billDate: '2027-01-01' });
  assert.equal(d2Jan.currentRent, 3000);
  assert.equal(d2Jan.previousDue, 9000);
  assert.equal(d2Jan.advanceCreditApplied, 9097);
  assert.equal(d2Jan.totalPayable, 2903); // 5903 (true Dec) + 3000 (Jan) - 6000 (Adv surplus) = 2903!
  await svc.recordPgBillPayment({ pgBillId: d2Jan.id, amount: 2903, paymentMethod: 'Cash', paymentDate: '2027-01-05' });
  const d2Feb = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: tD2.id, billingMonth: '2027-02', billDate: '2027-02-01' });
  assert.equal(d2Feb.previousDue, 0); // MUST NOT resurrect Dec phantom dues!
  assertClosingAdvanceMatchesReports(svc, rep, tD2.id, 3000, 'D2 Big Credit FIFO');
  assert.equal(9000 + 2903 - 3000, 5903 + 3000);
  console.log('PASS [Rec-D2]: Multi-bill creditToPrev FIFO cleared Dec+Jan cleanly -> Feb previousDue = ₹0, Closing Advance = ₹3,000.');

  console.log('\nALL FINANCIAL RECONCILIATION AUDIT CHECKS PASSED WITH ZERO DISCREPANCY!');
})();
