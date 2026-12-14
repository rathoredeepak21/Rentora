const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const webRoot = path.resolve(__dirname, '..', '..');
const repoRoot = path.resolve(webRoot, '..');

function loadPgService(options = {}) {
  const win = {
    location: { hash: '#pg/tenants' },
    __rentoraState: {
      isDemoMode: options.isDemoMode !== undefined ? options.isDemoMode : true,
      currentUser: options.currentUser || { uid: 'owner-vac-1', email: 'vac@rentora.in' }
    },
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
  return { svc: win.RentoraPGService, win };
}

async function setupPgAndRoom(svc, opts = {}) {
  const pg = await svc.createPgProperty({
    name: opts.pgName || 'Vacate Test PG',
    address: 'Noida',
    pgType: 'Boys',
    totalFloors: 2,
    totalRooms: 5,
    foodAvailability: 'Both',
    electricityBillType: opts.electricityBillType || 'included',
    electricityFixedAmount: opts.electricityFixedAmount || 0,
    electricityRatePerUnit: opts.electricityRatePerUnit || 0,
    sharingConfigurations: [
      { id: 'single', name: 'Single Sharing', bedCount: 1, withFoodRent: opts.rent || 6000, withoutFoodRent: 5000 },
      { id: 'double', name: 'Double Sharing', bedCount: 2, withFoodRent: 9000, withoutFoodRent: 7500 }
    ]
  });
  const room = await svc.createPgRoomWithBeds({
    pgId: pg.id,
    roomNumber: opts.roomNumber || '101',
    floor: '1st Floor',
    sharingType: opts.sharingType || 'Single',
    defaultBedRent: opts.rent || 6000
  });
  return { pg, room };
}

async function registerTenant(svc, pg, room, bedIndex, overrides = {}) {
  return svc.registerPgTenantWithAllocation({
    pgId: pg.id,
    roomId: room.room.id,
    bedId: room.beds[bedIndex].id,
    name: overrides.name || 'Arjun Mehta',
    mobile: overrides.mobile || '9876543201',
    email: overrides.email || 'arjun.m@gmail.com',
    gender: 'male',
    occupation: 'Student',
    emergencyContact: '9876500001',
    currentAddress: 'Sector 22, Noida',
    idProofType: 'Aadhaar Card',
    documentNumber: '123456789012',
    foodPreference: overrides.foodPreference || 'With Food',
    moveInDate: overrides.moveInDate || '2026-10-01',
    electricityBillType: overrides.electricityBillType,
    electricityFixedAmount: overrides.electricityFixedAmount,
    electricityRatePerUnit: overrides.electricityRatePerUnit,
    initialMeterReading: overrides.initialMeterReading,
    advanceDueAmount: overrides.advanceDueAmount !== undefined ? overrides.advanceDueAmount : (overrides.rent || 6000),
    advancePaidAmount: overrides.advancePaidAmount !== undefined ? overrides.advancePaidAmount : 0,
    advanceMethod: overrides.advanceMethod || 'Cash',
    securityDepositAmount: overrides.securityDepositAmount !== undefined ? overrides.securityDepositAmount : 0,
    securityDepositPaidAmount: overrides.securityDepositPaidAmount !== undefined ? overrides.securityDepositPaidAmount : 0,
    securityDepositMethod: overrides.securityDepositMethod || 'Cash',
    createTenantLogin: overrides.createTenantLogin !== undefined ? overrides.createTenantLogin : true
  });
}

(async () => {
  console.log('Running Rentora PG Bed Vacate / Tenant Checkout Tests (16 Scenarios)...\n');

  // 1 & 2 & 3: Mid-month, Last-day, February Non-Leap (28d) & Leap-Year (29d) Prorated Rent
  {
    const { svc } = loadPgService();
    const { pg, room } = await setupPgAndRoom(svc, { rent: 6000 });
    const reg = await registerTenant(svc, pg, room, 0, { moveInDate: '2023-01-01', mobile: '9876500011' });

    const midDec = svc.computePgCheckoutRentBreakdown(reg.tenant, '2026-12-15');
    assert.equal(midDec.totalDaysInMonth, 31);
    assert.equal(midDec.occupiedDays, 15);
    assert.equal(midDec.proratedCurrentMonthRent, Math.round((6000 * 15) / 31)); // ₹2,903

    const endDec = svc.computePgCheckoutRentBreakdown(reg.tenant, '2026-12-31');
    assert.equal(endDec.totalDaysInMonth, 31);
    assert.equal(endDec.occupiedDays, 31);
    assert.equal(endDec.proratedCurrentMonthRent, 6000);

    // 2025-02 (28 days)
    reg.tenant.applicableMonthlyRent = 5600;
    reg.tenant.monthlyRent = 5600;
    const febNonLeap = svc.computePgCheckoutRentBreakdown(reg.tenant, '2025-02-14');
    assert.equal(febNonLeap.totalDaysInMonth, 28);
    assert.equal(febNonLeap.occupiedDays, 14);
    assert.equal(febNonLeap.proratedCurrentMonthRent, 2800);

    // 2024-02 (29 days leap year)
    reg.tenant.applicableMonthlyRent = 5800;
    reg.tenant.monthlyRent = 5800;
    const febLeap = svc.computePgCheckoutRentBreakdown(reg.tenant, '2024-02-15');
    assert.equal(febLeap.totalDaysInMonth, 29);
    assert.equal(febLeap.occupiedDays, 15);
    assert.equal(febLeap.proratedCurrentMonthRent, 3000);

    // Reject vacatingDate earlier than moveInDate
    assert.throws(
      () => svc.computePgCheckoutRentBreakdown(reg.tenant, '2022-12-20'),
      /cannot be earlier than move-in date/
    );
    console.log('PASS [VAC-1..3]: Mid-month (15/31), Last-day (31/31), Feb non-leap (28d), Feb leap (29d), and move-in date guard verified.');
  }

  // 4, 5, 6, 7: Outstanding Dues + Unused Advance + Separate Security Deposit + Refund Settlement
  {
    const { svc } = loadPgService();
    const { pg, room } = await setupPgAndRoom(svc, { rent: 6000 });
    const reg = await registerTenant(svc, pg, room, 0, {
      mobile: '9876500022',
      moveInDate: '2026-10-01',
      advanceDueAmount: 6000,
      advancePaidAmount: 6000,
      securityDepositAmount: 10000,
      securityDepositPaidAmount: 10000
    });

    // Generate Nov 2026 bill (₹6,000) and pay ₹4,000 -> ₹2,000 previous unpaid bill remains
    const novBill = await svc.generatePgBillForTenant({ pgId: pg.id, pgTenantId: reg.tenant.id, billingMonth: '2026-11' });
    await svc.recordPgBillPayment({ pgBillId: novBill.id, amount: 4000, paymentDate: '2026-11-05', paymentMethod: 'Cash' });

    // Default (Toggle OFF): Advance Rent (₹6,000) is NON-REFUNDABLE and NOT auto-used for old bills.
    // Security Deposit (₹10,000) adjusts ₹2,000 unpaid Nov bill -> Net Deposit Refund = ₹8,000!
    const previewOff = svc.previewPgTenantVacateSettlement({ pgTenantId: reg.tenant.id, vacatingDate: '2026-12-15' });
    assert.equal(previewOff.previousBillsDue, 2000);
    assert.equal(previewOff.currentMonthRentDue, 0); // covered by prepaid advance for Dec
    assert.equal(previewOff.totalGrossDues, 2000);
    assert.equal(previewOff.advanceAndCreditsAppliedToDues, 0);
    assert.equal(previewOff.depositAdjustedToDues, 2000);
    assert.equal(previewOff.refundableAdvanceBalance, 0);
    assert.equal(previewOff.refundableDepositBalance, 8000);
    assert.equal(previewOff.totalRefundableToTenant, 8000);

    // Optional Toggle ON: also refunds unused Dec prepaid rent for remaining 16 days (round(6000*16/31) = ₹3,097)
    const previewOn = svc.previewPgTenantVacateSettlement({ pgTenantId: reg.tenant.id, vacatingDate: '2026-12-15', refundUnusedAdvanceRent: true });
    assert.equal(previewOn.eligibleRemainingDays, 16);
    assert.equal(previewOn.refundableAdvanceBalance, Math.round((6000 * 16) / 31)); // ₹3,097
    assert.equal(previewOn.refundableDepositBalance, 8000);
    assert.equal(previewOn.totalRefundableToTenant, 8000 + Math.round((6000 * 16) / 31));

    // UPI refund without UTR rejected
    await assert.rejects(
      () => svc.executePgTenantVacate({
        pgTenantId: reg.tenant.id, vacatingDate: '2026-12-15', reason: 'Job change',
        refundUnusedAdvanceRent: true, settlementAction: 'refund', paymentMethod: 'UPI', transactionReference: ''
      }),
      /UTR|Transaction ID/i
    );

    const exec = await svc.executePgTenantVacate({
      pgTenantId: reg.tenant.id,
      vacatingDate: '2026-12-15',
      reason: 'Relocated to Bengaluru',
      refundUnusedAdvanceRent: true,
      settlementAction: 'refund',
      paymentMethod: 'UPI',
      transactionReference: 'UTR-VAC-REF-101'
    });
    assert.equal(exec.vacateRecord.refundedAdvanceAmount, 3097);
    assert.equal(exec.vacateRecord.refundedDepositAmount, 8000);
    assert.equal(exec.vacateRecord.totalRefundedAmount, 11097);
    assert.equal(exec.bed.status, 'vacant');
    assert.equal(exec.bed.currentTenantId, null);
    assert.equal(exec.tenant.status, 'vacated');
    // Historical Nov bill must remain intact and marked paid via Security Deposit adjustment!
    const novAfter = svc.getPgTenantBills(reg.tenant.id).find(b => b.id === novBill.id);
    assert.equal(novAfter.currentRent, 6000);
    assert.equal(novAfter.remainingAmount, 0);
    assert.equal(novAfter.paymentStatus, 'paid');
    // Rentora App account UID preserved!
    assert.ok(exec.tenant.tenantAuthUid);

    // 14: Duplicate checkout blocked!
    await assert.rejects(
      () => svc.executePgTenantVacate({
        pgTenantId: reg.tenant.id, vacatingDate: '2026-12-15', reason: 'Retry',
        settlementAction: 'refund', paymentMethod: 'Cash'
      }),
      /already been checked out/i
    );

    // 13: Reallocate vacated bed to a brand new tenant!
    const newReg = await registerTenant(svc, pg, room, 0, {
      name: 'Vikram New', mobile: '9876500099', moveInDate: '2026-12-16'
    });
    assert.equal(newReg.tenant.bedId, exec.bed.id);
    assert.equal(svc.state.pgBeds.find(b => b.id === exec.bed.id).currentTenantId, newReg.tenant.id);
    assert.equal(svc.state.pgTenants.find(t => t.id === reg.tenant.id).status, 'vacated');
    console.log('PASS [VAC-4..7,13,14]: Default non-refundable advance, optional advance refund, deposit adjustment, bill reconciliation, duplicate guard & reallocation verified.');
  }

  // 8 & 9 & 10: Meter-Based Electricity + Security Deposit Explicit Adjustment + Collect Settlement
  {
    const { svc } = loadPgService();
    const { pg, room } = await setupPgAndRoom(svc, {
      rent: 6200,
      electricityBillType: 'metered',
      electricityRatePerUnit: 10
    });
    const reg = await registerTenant(svc, pg, room, 0, {
      mobile: '9876500033',
      moveInDate: '2026-11-01',
      electricityBillType: 'metered',
      electricityRatePerUnit: 10,
      initialMeterReading: 500,
      advancePaidAmount: 0,
      securityDepositAmount: 4000,
      securityDepositPaidAmount: 4000
    });

    // Reject lower meter reading
    assert.throws(
      () => svc.previewPgTenantVacateSettlement({
        pgTenantId: reg.tenant.id, vacatingDate: '2026-12-31', finalElectricityReading: 450
      }),
      /cannot be lower than initial reading/
    );

    // Reading 620 => 120 units * ₹10 = ₹1,200; Dec full rent = ₹6,200; Other = ₹300 => Gross = ₹7,700
    // Explicit NO deposit adjustment first -> net due ₹7,700, deposit held ₹4,000 untouched
    const noDepAdj = svc.previewPgTenantVacateSettlement({
      pgTenantId: reg.tenant.id, vacatingDate: '2026-12-31',
      finalElectricityReading: 620, otherCharges: 300, adjustDepositAgainstDues: false
    });
    assert.equal(noDepAdj.electricityCharge, 1200);
    assert.equal(noDepAdj.depositAdjustedToDues, 0);
    assert.equal(noDepAdj.netDueFromTenant, 7700);
    assert.equal(noDepAdj.refundableDepositBalance, 4000);

    // Explicit deposit adjustment enabled -> ₹4,000 deposit applied, net due = ₹3,700
    const withDepAdj = svc.previewPgTenantVacateSettlement({
      pgTenantId: reg.tenant.id, vacatingDate: '2026-12-31',
      finalElectricityReading: 620, otherCharges: 300, adjustDepositAgainstDues: true
    });
    assert.equal(withDepAdj.depositAdjustedToDues, 4000);
    assert.equal(withDepAdj.netDueFromTenant, 3700);
    assert.equal(withDepAdj.refundableDepositBalance, 0);

    const execCollect = await svc.executePgTenantVacate({
      pgTenantId: reg.tenant.id,
      vacatingDate: '2026-12-31',
      reason: 'Course completed',
      finalElectricityReading: 620,
      otherCharges: 300,
      adjustDepositAgainstDues: true,
      settlementAction: 'collect',
      paymentMethod: 'Cash'
    });
    assert.equal(execCollect.vacateRecord.collectedAmount, 3700);
    assert.equal(execCollect.vacateRecord.settlementStatus, 'collected_settled');
    assert.ok(execCollect.ledgerEntries.some(l => l.transactionType === 'security_deposit_adjustment' && l.amount === 4000));
    assert.ok(execCollect.payments.some(p => p.paymentCategory === 'checkout_due_collection' && p.amount === 3700));
    console.log('PASS [VAC-8..10]: Metered electricity, explicit security deposit adjustment, and Cash collection verified.');
  }

  // 11 & 12: Fixed Electricity + Tenant with Mid-Month Bed Transfer Before Vacate
  {
    const { svc } = loadPgService();
    const pg = await svc.createPgProperty({
      name: 'Transfer Vacate PG', address: 'Noida', pgType: 'Boys', totalFloors: 2, totalRooms: 5,
      foodAvailability: 'Both', electricityBillType: 'fixed', electricityFixedAmount: 620,
      sharingConfigurations: [
        { id: 'double', name: 'Double Sharing', bedCount: 2, withFoodRent: 6200, withoutFoodRent: 5000 },
        { id: 'single', name: 'Single Sharing', bedCount: 1, withFoodRent: 9300, withoutFoodRent: 8000 }
      ]
    });
    const rDouble = await svc.createPgRoomWithBeds({ pgId: pg.id, roomNumber: '101', floor: '1st Floor', sharingType: 'Double', defaultBedRent: 6200 });
    const rSingle = await svc.createPgRoomWithBeds({ pgId: pg.id, roomNumber: '201', floor: '2nd Floor', sharingType: 'Single', defaultBedRent: 9300 });

    const reg = await registerTenant(svc, pg, rDouble, 0, {
      mobile: '9876500044', moveInDate: '2026-11-01', rent: 6200,
      electricityBillType: 'fixed', electricityFixedAmount: 620,
      advancePaidAmount: 6200, securityDepositAmount: 0, securityDepositPaidAmount: 0
    });

    // Mid-month transfer on 11 Dec 2026 to Single Sharing ₹9,300 (deferred)
    await svc.executePgBedTransfer({
      pgTenantId: reg.tenant.id,
      toPgId: pg.id,
      toRoomId: rSingle.room.id,
      toBedId: rSingle.beds[0].id,
      transferDate: '2026-12-11',
      reason: 'Room upgrade',
      allowDeferredAdvance: true
    });

    // Vacate on 20 Dec 2026:
    // Occupied 1-10 Dec (10d) @ ₹6,200 = ₹2,000 + 11-20 Dec (10d) @ ₹9,300 = ₹3,000 => ₹5,000 prorated rent!
    // Fixed electricity 20/31 * ₹620 = ₹400
    const vacPreview = svc.previewPgTenantVacateSettlement({
      pgTenantId: reg.tenant.id, vacatingDate: '2026-12-20'
    });
    assert.equal(vacPreview.rentBreakdown.hadTransfersInVacatingMonth, true);
    assert.equal(vacPreview.rentBreakdown.proratedCurrentMonthRent, 5000);
    assert.equal(vacPreview.electricityCharge, 400);
    console.log('PASS [VAC-11..12]: Fixed electricity proration and mid-month Bed Transfer segment calculation verified.');
  }

  // 15: Owner-Level Isolation & Firestore Rules Parity
  {
    const { svc } = loadPgService({ isDemoMode: false, currentUser: { uid: 'owner-A' } });
    const { pg, room } = await setupPgAndRoom(svc, { rent: 6000 });
    svc.state.pgTenants.push({
      id: 'pgt-iso-1', ownerId: 'owner-A', pgId: pg.id, roomId: room.room.id, bedId: room.beds[0].id,
      name: 'Owner A Tenant', status: 'active', applicableMonthlyRent: 6000, monthlyRent: 6000
    });
    room.beds[0].status = 'occupied';
    room.beds[0].currentTenantId = 'pgt-iso-1';

    assert.throws(
      () => svc.previewPgTenantVacateSettlement({ pgTenantId: 'pgt-iso-1', vacatingDate: '2026-12-15', ownerId: 'owner-B' }),
      /Unauthorized/
    );

    const landlordRules = fs.readFileSync(path.join(repoRoot, 'Rentora Landload', 'firestore.rules'), 'utf8');
    const tenantRules = fs.readFileSync(path.join(repoRoot, 'RentoraTenant', 'firestore.rules'), 'utf8');
    const h1 = crypto.createHash('sha256').update(landlordRules).digest('hex');
    const h2 = crypto.createHash('sha256').update(tenantRules).digest('hex');
    assert.equal(h1, h2);
    assert.ok(landlordRules.includes('match /pg_vacates/{vacateId}'));
    assert.ok(landlordRules.includes('resource == null ||'));
    assert.ok(landlordRules.includes("request.resource.data.status in ['applied', 'settled']"));
    console.log('PASS [VAC-15]: Cross-owner checkout blocked and pg_vacates/pg_transfer_adjustments Firestore rules parity verified.');
  }

  // 16 & 17: All 6 Optional Advance Rent Refund Scenarios + Bill Reconciliation + 28/29/30/31-day Months
  {
    const { svc } = loadPgService();

    // Scenarios 1 & 2: Deposit ₹6,500, Monthly Rent ₹6,500 (prepaid), 31-day Dec, vacate on 9 Dec (22 unused days), Dues ₹2,500 (electricity/water)
    const { pg: pgS1, room: rS1 } = await setupPgAndRoom(svc, { pgName: 'Scenario PG 1', roomNumber: '101', rent: 6500 });
    const regS1 = await registerTenant(svc, pgS1, rS1, 0, {
      mobile: '9876501111', moveInDate: '2026-10-01', rent: 6500,
      advanceDueAmount: 6500, advancePaidAmount: 6500, securityDepositAmount: 6500, securityDepositPaidAmount: 6500
    });

    // Scenario 1 (Default OFF): Deposit ₹6,500 - Dues ₹2,500 = ₹4,000; Advance Refund = ₹0; Final Refund = ₹4,000
    const s1 = svc.previewPgTenantVacateSettlement({
      pgTenantId: regS1.tenant.id, vacatingDate: '2026-12-09', otherCharges: 2500
    });
    assert.equal(s1.refundUnusedAdvanceRent, false);
    assert.equal(s1.refundableAdvanceBalance, 0);
    assert.equal(s1.depositAdjustedToDues, 2500);
    assert.equal(s1.refundableDepositBalance, 4000);
    assert.equal(s1.totalRefundableToTenant, 4000);

    // Scenario 2 (Toggle ON): Security Deposit Refund ₹4,000 + Unused Advance Rent Refund (6500/31 * 22 = ₹4,613) = ₹8,613
    const s2 = svc.previewPgTenantVacateSettlement({
      pgTenantId: regS1.tenant.id, vacatingDate: '2026-12-09', otherCharges: 2500, refundUnusedAdvanceRent: true
    });
    assert.equal(s2.eligibleRemainingDays, 22);
    assert.equal(s2.refundableDepositBalance, 4000);
    assert.equal(s2.refundableAdvanceBalance, Math.round((6500 * 22) / 31)); // ₹4,613
    assert.equal(s2.totalRefundableToTenant, 4000 + Math.round((6500 * 22) / 31));

    // Scenario 3 (No dues): Toggle OFF -> ₹6,500; Toggle ON -> ₹6,500 + ₹4,613
    const s3Off = svc.previewPgTenantVacateSettlement({ pgTenantId: regS1.tenant.id, vacatingDate: '2026-12-09', refundUnusedAdvanceRent: false });
    const s3On = svc.previewPgTenantVacateSettlement({ pgTenantId: regS1.tenant.id, vacatingDate: '2026-12-09', refundUnusedAdvanceRent: true });
    assert.equal(s3Off.totalRefundableToTenant, 6500);
    assert.equal(s3On.totalRefundableToTenant, 6500 + Math.round((6500 * 22) / 31));

    // Scenario 4 (Deposit insufficient: Deposit ₹6,500, Dues ₹8,000):
    // Toggle OFF: Deposit Refund ₹0, Remaining Collectible ₹1,500
    // Toggle ON: Optional Advance Refund (₹4,613) stays separate; Remaining Collectible STILL ₹1,500!
    const s4Off = svc.previewPgTenantVacateSettlement({ pgTenantId: regS1.tenant.id, vacatingDate: '2026-12-09', otherCharges: 8000, refundUnusedAdvanceRent: false });
    assert.equal(s4Off.refundableDepositBalance, 0);
    assert.equal(s4Off.refundableAdvanceBalance, 0);
    assert.equal(s4Off.netDueFromTenant, 1500);
    const s4On = svc.previewPgTenantVacateSettlement({ pgTenantId: regS1.tenant.id, vacatingDate: '2026-12-09', otherCharges: 8000, refundUnusedAdvanceRent: true });
    assert.equal(s4On.refundableDepositBalance, 0);
    assert.equal(s4On.refundableAdvanceBalance, Math.round((6500 * 22) / 31));
    assert.equal(s4On.netDueFromTenant, 1500, 'Optional advance refund must NOT silently settle remaining dues');

    // Scenario 5 (Deposit adjustment disabled): Deposit untouched (₹6,500 refund), Dues ₹2,500 shown separately as collectible
    const s5 = svc.previewPgTenantVacateSettlement({
      pgTenantId: regS1.tenant.id, vacatingDate: '2026-12-09', otherCharges: 2500, adjustDepositAgainstDues: false
    });
    assert.equal(s5.depositAdjustedToDues, 0);
    assert.equal(s5.refundableDepositBalance, 6500);
    assert.equal(s5.netDueFromTenant, 2500);

    // Scenario 6 (No eligible prepaid rent): Toggle ON still computes ₹0 Advance Rent Refund
    const { pg: pgS6, room: rS6 } = await setupPgAndRoom(svc, { pgName: 'No Prepaid PG', roomNumber: '102', rent: 6500 });
    const regS6 = await registerTenant(svc, pgS6, rS6, 0, {
      mobile: '9876502222', moveInDate: '2026-10-01', rent: 6500,
      advanceDueAmount: 6500, advancePaidAmount: 0, securityDepositAmount: 6500, securityDepositPaidAmount: 6500
    });
    const s6 = svc.previewPgTenantVacateSettlement({ pgTenantId: regS6.tenant.id, vacatingDate: '2026-12-09', refundUnusedAdvanceRent: true });
    assert.equal(s6.refundableAdvanceBalance, 0);

    // 28/29-day Feb & 30-day April unused advance refund precision check
    const feb28 = svc.previewPgTenantVacateSettlement({ pgTenantId: regS1.tenant.id, vacatingDate: '2027-02-14', refundUnusedAdvanceRent: true });
    assert.equal(feb28.totalDaysInMonth, 28);
    assert.equal(feb28.eligibleRemainingDays, 14);
    assert.equal(feb28.refundableAdvanceBalance, Math.round((6500 * 14) / 28)); // ₹3,250
    const feb29 = svc.previewPgTenantVacateSettlement({ pgTenantId: regS1.tenant.id, vacatingDate: '2028-02-15', refundUnusedAdvanceRent: true });
    assert.equal(feb29.totalDaysInMonth, 29);
    assert.equal(feb29.eligibleRemainingDays, 14);
    assert.equal(feb29.refundableAdvanceBalance, Math.round((6500 * 14) / 29)); // ₹3,138
    const apr30 = svc.previewPgTenantVacateSettlement({ pgTenantId: regS1.tenant.id, vacatingDate: '2026-11-10', refundUnusedAdvanceRent: true });
    assert.equal(apr30.totalDaysInMonth, 30);
    assert.equal(apr30.eligibleRemainingDays, 20);
    assert.equal(apr30.refundableAdvanceBalance, Math.round((6500 * 20) / 30)); // ₹4,333

    // Bill reconciliation during Deposit Adjustment + Refund (₹2,000 old bill settled by ₹6,500 deposit -> ₹4,500 deposit refund, old bill marked Paid)
    const novBillS1 = await svc.generatePgBillForTenant({ pgId: pgS1.id, pgTenantId: regS1.tenant.id, billingMonth: '2026-11' });
    await svc.recordPgBillPayment({ pgBillId: novBillS1.id, amount: 4500, paymentDate: '2026-11-05', paymentMethod: 'Cash' }); // ₹2,000 unpaid remains
    const execS1 = await svc.executePgTenantVacate({
      pgTenantId: regS1.tenant.id, vacatingDate: '2026-12-09', reason: 'End of stay',
      refundUnusedAdvanceRent: true, settlementAction: 'refund', paymentMethod: 'Cash', idempotencyKey: 'idem-sc-rec-1'
    });
    assert.equal(execS1.vacateRecord.refundedDepositAmount, 4500);
    assert.equal(execS1.vacateRecord.refundedAdvanceAmount, 4613);
    assert.equal(execS1.vacateRecord.totalRefundedAmount, 9113);
    const novAfterS1 = svc.getPgTenantBills(regS1.tenant.id).find(b => b.id === novBillS1.id);
    assert.equal(novAfterS1.remainingAmount, 0);
    assert.equal(novAfterS1.paymentStatus, 'paid');
    await assert.rejects(
      () => svc.recordPgBillPayment({ pgBillId: novBillS1.id, amount: 500, paymentDate: '2026-12-10', paymentMethod: 'Cash' }),
      /already fully paid/
    );
    // Separate ledger & payment transactions for deposit refund vs advance rent refund
    assert.equal(execS1.payments.filter(p => p.paymentCategory === 'security_deposit_refund').length, 1);
    assert.equal(execS1.payments.filter(p => p.paymentCategory === 'advance_rent_refund').length, 1);
    assert.equal(execS1.ledgerEntries.filter(l => l.transactionType === 'security_deposit_adjustment').length, 1);

    console.log('PASS [VAC-16..17]: All 6 Optional Advance Rent Refund scenarios, 28/29/30/31-day calculations, separate ledger/refund txns, and bill reconciliation verified.');
  }

  console.log('\nALL RENTORA PG BED VACATE / CHECKOUT TESTS PASSED!');
})();
