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

    // Checkout on 15 Dec 2026 -> Dec prorated rent = ₹2,903; Prev due = ₹2,000 -> Gross dues = ₹4,903
    // Standing advance = ₹6,000 -> covers ₹4,903, leaving ₹1,097 unused advance + ₹10,000 untouched deposit = ₹11,097 refund!
    const preview = svc.previewPgTenantVacateSettlement({ pgTenantId: reg.tenant.id, vacatingDate: '2026-12-15' });
    assert.equal(preview.previousBillsDue, 2000);
    assert.equal(preview.currentMonthRentDue, 2903);
    assert.equal(preview.totalGrossDues, 4903);
    assert.equal(preview.advanceAndCreditsAppliedToDues, 4903);
    assert.equal(preview.depositAdjustedToDues, 0);
    assert.equal(preview.refundableAdvanceBalance, 1097);
    assert.equal(preview.refundableDepositBalance, 10000);
    assert.equal(preview.totalRefundableToTenant, 11097);

    // UPI refund without UTR rejected
    await assert.rejects(
      () => svc.executePgTenantVacate({
        pgTenantId: reg.tenant.id, vacatingDate: '2026-12-15', reason: 'Job change',
        settlementAction: 'refund', paymentMethod: 'UPI', transactionReference: ''
      }),
      /UTR|Transaction ID/i
    );

    const exec = await svc.executePgTenantVacate({
      pgTenantId: reg.tenant.id,
      vacatingDate: '2026-12-15',
      reason: 'Relocated to Bengaluru',
      settlementAction: 'refund',
      paymentMethod: 'UPI',
      transactionReference: 'UTR-VAC-REF-101'
    });
    assert.equal(exec.vacateRecord.refundedAdvanceAmount, 1097);
    assert.equal(exec.vacateRecord.refundedDepositAmount, 10000);
    assert.equal(exec.vacateRecord.totalRefundedAmount, 11097);
    assert.equal(exec.bed.status, 'vacant');
    assert.equal(exec.bed.currentTenantId, null);
    assert.equal(exec.tenant.status, 'vacated');
    // Historical Nov bill must remain untouched!
    assert.equal(svc.state.pgBills.find(b => b.id === novBill.id).currentRent, 6000);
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
    console.log('PASS [VAC-4..7,13,14]: Outstanding dues, unused advance, separate deposit refund, duplicate guard & bed reallocation verified.');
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

  console.log('\nALL RENTORA PG BED VACATE / CHECKOUT TESTS PASSED!');
})();
