const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const webRoot = path.resolve(__dirname, '..', '..');

function loadPgService() {
  const win = {
    __rentoraState: { isDemoMode: true, currentUser: { uid: 'owner-p3', email: 'p3@test.com' } },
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
  return win.RentoraPGService;
}

(async () => {
  console.log('Running Rentora PG Phase 3 + Phase 3 Corrections Verification Suite...\n');
  const svc = loadPgService();

  // Setup PG 1 (Food Availability = Both, Unlimited Custom Sharing beyond 5 beds!)
  const pg1 = await svc.createPgProperty({
    name: 'Shree Krishna PG',
    address: 'Sector 22, Noida',
    pgType: 'Boys',
    totalFloors: 3,
    totalRooms: 6,
    foodAvailability: 'Both',
    sharingConfigs: [
      { id: 'single', sharingName: 'Single', bedCount: 1, withFoodRent: 9000, withoutFoodRent: 7000 },
      { id: 'double', sharingName: 'Double', bedCount: 2, withFoodRent: 7500, withoutFoodRent: 6000 },
      { id: 'triple', sharingName: 'Triple', bedCount: 3, withFoodRent: 5000, withoutFoodRent: 3500 },
      { id: 'dorm8', sharingName: '8 Sharing Dorm', bedCount: 8, withFoodRent: 4200, withoutFoodRent: 3000 }
    ]
  });

  // PG 2: With Food ONLY (Without Food disabled)
  const pgWithFoodOnly = await svc.createPgProperty({
    name: 'Meals Only PG',
    address: 'Malviya Nagar, Jaipur',
    pgType: 'Co-living',
    totalFloors: 2,
    totalRooms: 3,
    foodAvailability: 'With Food',
    sharingConfigs: [
      { id: 'double', sharingName: 'Double', bedCount: 2, withFoodRent: 8000, withoutFoodRent: 6500 }
    ]
  });

  // PG 3: Legacy PG WITHOUT sharingConfigs (Backward Compatibility check)
  const pgLegacy = await svc.createPgProperty({
    name: 'Legacy Heritage PG',
    address: 'Civil Lines',
    pgType: 'Girls',
    totalFloors: 2,
    totalRooms: 2,
    foodAvailability: 'Without Food'
  });

  svc.switchActivePgProperty(pg1.id);

  // Create Triple Sharing room, 8-Sharing unlimited custom room (> 5 beds!), Double (PG 2), Legacy Double (PG 3)
  const r101Triple = await svc.createPgRoomWithBeds({
    pgId: pg1.id, roomNumber: '101', floor: '1st Floor',
    sharingType: 'Triple', sharingConfigId: 'triple', sharingName: 'Triple', defaultBedRent: 5000
  });
  const r102Dorm8 = await svc.createPgRoomWithBeds({
    pgId: pg1.id, roomNumber: '102', floor: '2nd Floor',
    sharingType: 'Custom', customSharingCount: 8, sharingConfigId: 'dorm8', sharingName: '8 Sharing Dorm', defaultBedRent: 4200
  });
  assert.equal(r102Dorm8.beds.length, 8, 'Unlimited custom sharing beyond 5 beds must create 8 beds cleanly');

  // Inactive bed guard on Dorm Bed 8
  await svc.updatePgBed(r102Dorm8.beds[7].id, { status: 'inactive' });

  const r201 = await svc.createPgRoomWithBeds({
    pgId: pgWithFoodOnly.id, roomNumber: '201', floor: '1st Floor',
    sharingType: 'Double', sharingConfigId: 'double', sharingName: 'Double', defaultBedRent: 8000
  });
  const r301Legacy = await svc.createPgRoomWithBeds({
    pgId: pgLegacy.id, roomNumber: '301', floor: '1st Floor',
    sharingType: 'Double', defaultBedRent: 6200
  });
  console.log('PASS [C-9]: PG Food-Wise Rent Config & Unlimited Custom Sharing (8-bed Dorm) created cleanly.');

  // Base valid mandatory payload template
  const baseMandatory = {
    pgId: pg1.id,
    roomId: r101Triple.room.id,
    bedId: r101Triple.beds[0].id,
    name: 'Rohan Sharma',
    mobile: '9876543210',
    email: 'Rohan.Sharma@gmail.com',
    gender: 'Male',
    occupation: 'Software Engineer',
    emergencyContact: '9876500001',
    currentAddress: 'Sector 15, Noida',
    idProofType: 'Aadhaar Card',
    documentNumber: '123456789012',
    foodPreference: 'With Food',
    moveInDate: '2026-12-01',
    advanceDueAmount: 5000,
    advancePaidAmount: 5000,
    advanceStatus: 'paid',
    advanceMethod: 'UPI',
    advanceTxnRef: '  UTR99887766  ',
    securityDepositAmount: 10000,
    securityDepositPaidAmount: 10000,
    securityDepositStatus: 'paid',
    securityDepositMethod: 'Cash',
    securityDepositRefundable: true,
    createTenantLogin: true
  };

  // TEST 1: All 9 mandatory fields validated cleanly
  const mandatoryMissingCases = [
    ['Full Name', { name: '   ' }, /Full Name is required/],
    ['Mobile Number', { mobile: '123456' }, /exactly 10 digits/],
    ['Gmail / Email (missing)', { email: '' }, /Gmail \/ Email is required/],
    ['Gmail / Email (invalid)', { email: 'not-valid' }, /valid email/],
    ['Gender', { gender: '' }, /Gender is required/],
    ['Occupation', { occupation: '  ' }, /Occupation is required/],
    ['Emergency Contact', { emergencyContact: '' }, /Emergency Contact is required/],
    ['Current Address', { currentAddress: '' }, /Current Address is required/],
    ['ID Proof Type (None)', { idProofType: 'None' }, /ID Proof Type is required/],
    ['ID Proof Number', { documentNumber: '' }, /Number is required/i]
  ];

  for (const [label, patch, regex] of mandatoryMissingCases) {
    await assert.rejects(
      () => svc.registerPgTenantWithAllocation({ ...baseMandatory, ...patch }),
      regex,
      `Missing/invalid ${label} must be rejected`
    );
  }
  console.log('PASS [C-1]: All 9 mandatory tenant fields (including Gmail, Occupation, Emergency Contact, Address, ID Proof Type & Number) strictly enforced.');

  // TEST 2 & 3 & 4 & 5: Payment Method & UTR Validation (UPI, Cash, Bank Transfer, Other)
  await assert.rejects(
    () => svc.registerPgTenantWithAllocation({ ...baseMandatory, advanceMethod: 'UPI', advanceTxnRef: '   ' }),
    /UTR is mandatory for UPI/
  );
  await assert.rejects(
    () => svc.registerPgTenantWithAllocation({
      ...baseMandatory,
      securityDepositMethod: 'UPI',
      securityDepositTxnRef: ''
    }),
    /Security Deposit.*UTR is mandatory for UPI/
  );
  console.log('PASS [C-2]: UPI without UTR rejected for both Advance Rent and Security Deposit.');

  // Register Tenant A on Room 101 Bed 1: With Food (₹5,000 auto-calc), UPI + UTR trimmed, Cash Security Deposit (no txn ref)
  const tA = await svc.registerPgTenantWithAllocation({
    ...baseMandatory,
    bedId: r101Triple.beds[0].id,
    name: 'Tenant A (With Food)',
    mobile: '9876543210',
    email: 'TenantA@gmail.com',
    foodPreference: 'With Food',
    advanceStatus: 'paid',
    advancePaidAmount: 5000,
    advanceMethod: 'UPI',
    advanceTxnRef: '  UTR-ADV-101  ',
    securityDepositAmount: 8000,
    securityDepositPaidAmount: 8000,
    securityDepositStatus: 'paid',
    securityDepositMethod: 'Cash',
    securityDepositTxnRef: 'SHOULD_BE_CLEARED'
  });

  assert.equal(tA.tenant.applicableMonthlyRent, 5000);
  assert.equal(tA.tenant.monthlyRent, 5000);
  assert.equal(tA.tenant.foodPreference, 'With Food');
  assert.equal(tA.tenant.sharingType, 'Triple');
  assert.equal(tA.tenant.allocationDate, '2026-12-01');
  assert.ok(tA.tenant.rentConfigReference.includes(':triple:v1'));
  assert.equal('loginPassword' in tA.tenant, false);
  const tAPayAdv = tA.payments.find(p => p.paymentCategory === 'advance_rent');
  const tAPayDep = tA.payments.find(p => p.paymentCategory === 'security_deposit');
  assert.equal(tAPayAdv.transactionReference, 'UTR-ADV-101', 'UPI UTR must be trimmed & saved');
  assert.equal(tAPayDep.paymentMethod, 'Cash');
  assert.equal(tAPayDep.transactionReference, null, 'Cash must NOT require or store Transaction ID');
  console.log('PASS [C-3,4,7]: UPI UTR trimmed & saved; Cash succeeded without Transaction ID; With Food auto-rent ₹5,000 locked.');

  // TEST 6 & 8 & 5: Register Tenant B (With Food ₹5,000, Bank Transfer optional no ref) & Tenant C (Without Food ₹3,500, Other optional ref) IN SAME ROOM 101!
  const tB = await svc.registerPgTenantWithAllocation({
    ...baseMandatory,
    bedId: r101Triple.beds[1].id,
    name: 'Tenant B (With Food)',
    mobile: '9822211002',
    email: 'tenantb@gmail.com',
    foodPreference: 'With Food',
    advanceDueAmount: 5000,
    advancePaidAmount: 3000,
    advanceStatus: 'partial',
    advanceMethod: 'Bank Transfer',
    advanceTxnRef: '', // optional blank!
    securityDepositAmount: 8000,
    securityDepositPaidAmount: 0,
    securityDepositStatus: 'unpaid',
    securityDepositMethod: 'Bank Transfer'
  });
  assert.equal(tB.tenant.applicableMonthlyRent, 5000);
  assert.equal(tB.payments[0].paymentMethod, 'Bank Transfer');
  assert.equal(tB.payments[0].transactionReference, null);

  const tC = await svc.registerPgTenantWithAllocation({
    ...baseMandatory,
    bedId: r101Triple.beds[2].id,
    name: 'Tenant C (Without Food)',
    mobile: '9811100223',
    email: 'tenantc@gmail.com',
    foodPreference: 'Without Food',
    advanceDueAmount: 3500, // Note: even if caller passed wrong rent, auto-calc derives ₹3,500!
    advancePaidAmount: 3500,
    advanceStatus: 'paid',
    advanceMethod: 'Other',
    advanceTxnRef: 'CHQ-7712',
    securityDepositAmount: 8000,
    securityDepositPaidAmount: 4000,
    securityDepositStatus: 'partial',
    securityDepositMethod: 'Bank Transfer',
    securityDepositTxnRef: 'NEFT-9001'
  });
  assert.equal(tC.tenant.foodPreference, 'Without Food');
  assert.equal(tC.tenant.applicableMonthlyRent, 3500, 'Without Food must automatically calculate ₹3,500');
  assert.equal(tC.tenant.monthlyRent, 3500);
  const tCDepPay = tC.payments.find(p => p.paymentCategory === 'security_deposit');
  assert.equal(tCDepPay.paymentMethod, 'Bank Transfer');
  assert.equal(tCDepPay.transactionReference, 'NEFT-9001');
  console.log('PASS [C-5,6,8]: Different food preferences in SAME Room 101 (₹5,000 + ₹5,000 + ₹3,500) & optional Bank/Other refs verified.');

  // Record payment modal / API validation for UPI without UTR vs with UTR & Cash
  await assert.rejects(
    () => svc.recordPgTenantPayment({
      pgTenantId: tB.tenant.id,
      paymentCategory: 'advance_rent',
      amount: 2000,
      paymentMethod: 'UPI',
      transactionReference: ''
    }),
    /UTR is mandatory/
  );
  await svc.recordPgTenantPayment({
    pgTenantId: tB.tenant.id,
    paymentCategory: 'advance_rent',
    amount: 2000,
    paymentMethod: 'UPI',
    transactionReference: '  UTR-REM-202  '
  });
  const tBPayments = svc.getPgTenantPayments(tB.tenant.id);
  assert.equal(tBPayments.length, 2);
  assert.ok(tBPayments.some(p => p.transactionReference === 'UTR-REM-202'), 'Recorded UTR payment must exist in immutable ledger');

  // TEST 10: Disabled food options rejected on With Food only PG
  await assert.rejects(
    () => svc.registerPgTenantWithAllocation({
      ...baseMandatory,
      pgId: pgWithFoodOnly.id,
      roomId: r201.room.id,
      bedId: r201.beds[0].id,
      foodPreference: 'Without Food',
      advanceDueAmount: 6500,
      advancePaidAmount: 0,
      advanceStatus: 'unpaid',
      securityDepositAmount: 0,
      securityDepositPaidAmount: 0,
      securityDepositStatus: 'unpaid'
    }),
    /disabled by Meals Only PG/
  );
  console.log('PASS [C-10]: Disabled food option ("Without Food" in With-Food-Only PG) rejected cleanly.');

  // TEST 4 (Safe Deletion of Referenced Sharing Config) & TEST 11 (Historical Rent Protection)
  await assert.rejects(
    () => svc.updatePgProperty(pg1.id, {
      sharingConfigs: [
        { id: 'single', sharingName: 'Single', bedCount: 1, withFoodRent: 9500, withoutFoodRent: 7500 },
        { id: 'double', sharingName: 'Double', bedCount: 2, withFoodRent: 8000, withoutFoodRent: 6500 },
        // Attempt to remove 'triple' which has active tenants A, B, C!
        { id: 'dorm8', sharingName: '8 Sharing Dorm', bedCount: 8, withFoodRent: 4500, withoutFoodRent: 3300 }
      ]
    }),
    /Cannot remove sharing configuration "Triple"/
  );

  // Update Triple rates in pg1 from 5000/3500 -> 6200/4700!
  const updatedPg1 = await svc.updatePgProperty(pg1.id, {
    sharingConfigs: [
      { id: 'single', sharingName: 'Single', bedCount: 1, withFoodRent: 9500, withoutFoodRent: 7500 },
      { id: 'double', sharingName: 'Double', bedCount: 2, withFoodRent: 8000, withoutFoodRent: 6500 },
      { id: 'triple', sharingName: 'Triple', bedCount: 3, withFoodRent: 6200, withoutFoodRent: 4700 },
      { id: 'dorm8', sharingName: '8 Sharing Dorm', bedCount: 8, withFoodRent: 4800, withoutFoodRent: 3400 }
    ]
  });
  assert.equal(updatedPg1.rentConfigVersion, 2);

  // Existing tenants MUST retain historical rent (5000, 5000, 3500) & historical payments unchanged!
  assert.equal(svc.state.pgTenants.find(t => t.id === tA.tenant.id).applicableMonthlyRent, 5000);
  assert.equal(svc.state.pgTenants.find(t => t.id === tB.tenant.id).applicableMonthlyRent, 5000);
  assert.equal(svc.state.pgTenants.find(t => t.id === tC.tenant.id).applicableMonthlyRent, 3500);

  // New allocation under updated PG v2 (Dorm 8 Bed 1 Without Food -> gets new rate ₹3,400!)
  const tD = await svc.registerPgTenantWithAllocation({
    ...baseMandatory,
    pgId: pg1.id,
    roomId: r102Dorm8.room.id,
    bedId: r102Dorm8.beds[0].id,
    name: 'Tenant D (Dorm 8 Without Food)',
    mobile: '9899887766',
    email: 'tenantd@gmail.com',
    foodPreference: 'Without Food',
    advanceDueAmount: 3400,
    advancePaidAmount: 3400,
    advanceStatus: 'paid',
    advanceMethod: 'Cash',
    securityDepositAmount: 5000,
    securityDepositPaidAmount: 0,
    securityDepositStatus: 'unpaid'
  });
  assert.equal(tD.tenant.applicableMonthlyRent, 3400);
  assert.equal(tD.tenant.rentConfigVersion, 2);
  console.log('PASS [C-11]: Historical rent protection verified (existing tenants stay at ₹5k/₹5k/₹3.5k while new allocation gets v2 ₹3.4k); unsafe config deletion blocked.');

  // TEST 12: Dashboard expectedMonthlyIncome uses individual tenant rents (5000 + 5000 + 3500 + 3400 = 16900), excluding deposits (8000 + 0 + 4000 + 0 = 12000)
  const pg1Stats = svc.computePgDashboardStats(pg1.id);
  assert.equal(pg1Stats.totalTenants, 4);
  assert.equal(pg1Stats.expectedMonthlyIncome, 16900);
  assert.equal(pg1Stats.advanceRentReceived, 16900);
  assert.equal(pg1Stats.totalSecurityDepositsHeld, 12000);
  console.log('PASS [C-12]: Dashboard stats accurately aggregate individual tenant food-wise rents (₹16,900) separate from Security Deposits (₹12,000).');

  // Backward compatibility check on Legacy PG without sharingConfigs
  const tLeg = await svc.registerPgTenantWithAllocation({
    ...baseMandatory,
    pgId: pgLegacy.id,
    roomId: r301Legacy.room.id,
    bedId: r301Legacy.beds[0].id,
    name: 'Legacy Resident',
    mobile: '9777666555',
    email: 'legacy@gmail.com',
    foodPreference: 'Without Food',
    advanceDueAmount: 6200,
    advancePaidAmount: 6200,
    advanceStatus: 'paid',
    advanceMethod: 'Cash',
    securityDepositAmount: 0,
    securityDepositPaidAmount: 0,
    securityDepositStatus: 'unpaid'
  });
  assert.equal(tLeg.tenant.applicableMonthlyRent, 6200);
  console.log('PASS [C-BC]: Backward-compatible fallback works seamlessly for legacy PGs without sharingConfigs.');

  // Occupied / Inactive bed & duplicate guard + Account reuse + Edit Tenant mandatory field check
  await assert.rejects(
    () => svc.registerPgTenantWithAllocation({
      ...baseMandatory,
      roomId: r102Dorm8.room.id,
      bedId: r102Dorm8.beds[7].id, // inactive
      mobile: '9666555444',
      email: 'newuser@gmail.com'
    }),
    /not vacant/
  );
  // Reuse existing owner-scoped tenant Auth UID across PG 2
  const reusedRes = await svc.registerPgTenantWithAllocation({
    ...baseMandatory,
    pgId: pgWithFoodOnly.id,
    roomId: r201.room.id,
    bedId: r201.beds[0].id,
    name: 'Rohan Reuse',
    mobile: '9876543210',
    email: 'TenantA@gmail.com',
    foodPreference: 'With Food',
    advanceDueAmount: 8000,
    advancePaidAmount: 8000,
    advanceStatus: 'paid',
    advanceMethod: 'Cash',
    securityDepositAmount: 0,
    securityDepositPaidAmount: 0,
    securityDepositStatus: 'unpaid'
  });
  assert.equal(reusedRes.accountInfo.accountMode, 'reused_linked');
  assert.equal(reusedRes.tenant.tenantAuthUid, tA.tenant.tenantAuthUid);
  await assert.rejects(
    () => svc.updatePgTenantDetails(tA.tenant.id, { email: '', occupation: 'Developer' }),
    /Gmail \/ Email is required/
  );
  await svc.updatePgTenantDetails(tA.tenant.id, { occupation: 'Senior Architect' });
  assert.equal(svc.state.pgTenants.find(t => t.id === tA.tenant.id).occupation, 'Senior Architect');
  assert.equal(svc.state.pgTenants.find(t => t.id === tA.tenant.id).applicableMonthlyRent, 5000);

  // =========================================================================
  // PHASE 3 VALIDATION ENHANCEMENT: MOBILE, EMAIL DOMAIN, OCCUPATION & DYNAMIC ID PROOF
  // =========================================================================
  // V-1: Mobile numbers (9 digits, 10 digits, 11 digits, non-digits, spaces)
  assert.equal(svc.normalizeIndianMobile('9876543210'), '9876543210');
  assert.equal(svc.normalizeIndianMobile('0123456789'), '0123456789');
  for (const badMob of ['987654321', '98765432101', '98765abc10', '98765 43210', '+919876543210', '98765-43210', ' 9876543210']) {
    assert.throws(() => svc.normalizeIndianMobile(badMob), /digits/i, `Must reject invalid mobile "${badMob}"`);
  }
  console.log('PASS [V-1]: Mobile strict 10-digit digits-only validation (9/10/11/non-digit/spaces) passed.');

  // V-2: Email domain whitelist (gmail.com, yahoo.com, zoho.com), case-insensitivity & trim
  assert.equal(svc.validateRequiredEmail('  User@GMAIL.COM  '), 'user@gmail.com');
  assert.equal(svc.validateRequiredEmail('Tenant.Test@Yahoo.Com'), 'tenant.test@yahoo.com');
  assert.equal(svc.validateRequiredEmail('hello@ZOHO.com '), 'hello@zoho.com');
  for (const badEmail of ['user@hotmail.com', 'user@outlook.com', 'user@gmail.co.in', 'user@company.in', 'bad-format', '']) {
    assert.throws(() => svc.validateRequiredEmail(badEmail), /gmail\.com|valid email|required/i, `Must reject invalid email "${badEmail}"`);
  }
  console.log('PASS [V-2]: Email domain whitelist (gmail/yahoo/zoho), case-insensitivity & trimming verified.');

  // V-3: Occupation suggestions & custom occupation entry
  const expectedOcc = ['Student', 'Business', 'Teacher', 'Private Job', 'Government Job', 'Farmer', 'Self Employed', 'Homemaker', 'Retired', 'Other'];
  expectedOcc.forEach(o => assert.ok(svc.PG_OCCUPATION_SUGGESTIONS.includes(o), `Missing occupation suggestion: ${o}`));
  const tCustomOcc = await svc.registerPgTenantWithAllocation({
    ...baseMandatory,
    roomId: r102Dorm8.room.id,
    bedId: r102Dorm8.beds[1].id,
    name: 'Custom Occ Tenant',
    mobile: '9800011223',
    email: 'Custom.Occ@Yahoo.Com',
    occupation: 'Marine Robotics Engineer', // custom value not in list
    idProofType: 'PAN Card',
    documentNumber: 'abcde1234a', // lowercase -> uppercased to ABCDE1234A
    foodPreference: 'With Food',
    advanceDueAmount: 4800,
    advancePaidAmount: 4800,
    advanceStatus: 'paid',
    advanceMethod: 'Cash',
    securityDepositAmount: 0,
    securityDepositPaidAmount: 0,
    securityDepositStatus: 'unpaid'
  });
  assert.equal(tCustomOcc.tenant.occupation, 'Marine Robotics Engineer');
  assert.equal(tCustomOcc.tenant.email, 'custom.occ@yahoo.com');
  assert.equal(tCustomOcc.tenant.documentNumber, 'ABCDE1234A');
  console.log('PASS [V-3]: Searchable occupation options verified & custom occupation saved cleanly.');

  // V-4: Dynamic ID Proof validation (Aadhaar, PAN, Voter ID, Passport) & Type switching revalidation
  assert.equal(svc.validateIdProofNumber('Aadhaar Card', '123456789012').documentNumber, '123456789012');
  for (const badAadhaar of ['12345678901', '1234567890123', '1234ABCD9012', '1234 5678 9012', '1234-5678-9012']) {
    assert.throws(() => svc.validateIdProofNumber('Aadhaar Card', badAadhaar), /12 digits/i);
  }

  assert.equal(svc.validateIdProofNumber('PAN Card', 'abcde1234z').documentNumber, 'ABCDE1234Z');
  for (const badPan of ['ABCD1234Z', 'ABCDE12345', '12345ABCDE', 'ABCDE1234A1', 'AB-DE1234Z']) {
    assert.throws(() => svc.validateIdProofNumber('PAN Card', badPan), /ABCDE1234A/i);
  }

  assert.equal(svc.validateIdProofNumber('Voter ID', 'abc1234567').documentNumber, 'ABC1234567');
  for (const badVoter of ['AB1234567', 'ABCD123456', 'ABC123456A', '1234567890']) {
    assert.throws(() => svc.validateIdProofNumber('Voter ID', badVoter), /ABC1234567/i);
  }

  assert.equal(svc.validateIdProofNumber('Passport', 'a1234567').documentNumber, 'A1234567');
  assert.equal(svc.validateIdProofNumber('Indian Passport', 'P7654321').documentNumber, 'P7654321');
  for (const badPassport of ['A123456', 'AB123456', '12345678', 'A12345678']) {
    assert.throws(() => svc.validateIdProofNumber('Passport', badPassport), /A1234567/i);
  }

  // Revalidating same ID number after switching ID Proof Type
  assert.equal(svc.validateIdProofNumber('PAN Card', 'ABCDE1234A').documentNumber, 'ABCDE1234A');
  assert.throws(() => svc.validateIdProofNumber('Aadhaar Card', 'ABCDE1234A'), /12 digits/i);
  assert.throws(() => svc.validateIdProofNumber('Voter ID', 'A1234567'), /ABC1234567/i);
  console.log('PASS [V-4]: Aadhaar, PAN, Voter ID, Passport validation + ID Type switch revalidation passed.');

  console.log('\nALL PHASE 3 + CORRECTIONS + VALIDATION ENHANCEMENT TESTS PASSED!');
})();
