const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const webRoot = path.resolve(__dirname, '..', '..');

function loadPhase5Modules(uid = 'owner-p5') {
  const win = {
    __rentoraState: { isDemoMode: false, currentUser: { uid, email: `${uid}@test.com` } },
    renderPgDashboard: () => {},
    showRentoraToast: () => {},
    localStorage: {
      _m: new Map(),
      getItem(k) { return this._m.has(k) ? this._m.get(k) : null; },
      setItem(k, v) { this._m.set(k, String(v)); }
    },
    firebase: {
      auth: () => ({ currentUser: { uid, email: `${uid}@test.com` } })
    }
  };
  win.window = win;
  const ctx = vm.createContext(win);
  ctx.console = console;
  vm.runInContext(fs.readFileSync(path.join(webRoot, 'assets', 'js', 'rentora-excel-engine.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(webRoot, 'pg', 'pg-service.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(webRoot, 'pg', 'pg-billing-pdf.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(webRoot, 'pg', 'pg-reports-service.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(webRoot, 'pg', 'pg-export.js'), 'utf8'), ctx);
  return {
    win,
    svc: win.RentoraPGService,
    reports: win.RentoraPGReports,
    exp: win.RentoraPGExport,
    xlEng: win.RentoraExcelEngine
  };
}

// Lightweight SheetJS API test double to verify workbook structure deterministically offline
const mockXlsx = {
  utils: {
    aoa_to_sheet: (rows) => ({ rows }),
    book_new: () => ({ SheetNames: [], Sheets: {} }),
    book_append_sheet: (wb, ws, name) => {
      wb.SheetNames.push(name);
      wb.Sheets[name] = ws;
    }
  }
};

(async () => {
  console.log('Running Rentora PG Phase 5 Reports, Financial Analytics & Export Tests...\n');

  // -----------------------------------------------------------------------
  // TEST 1-3: Demo Multi-PG Fixture Calculations, Food/Sharing & Occupancy
  // -----------------------------------------------------------------------
  {
    const { win, svc, reports } = loadPhase5Modules('demo-user-1');
    win.__rentoraState.isDemoMode = true;
    svc.loadPgDemoData();

    const snapAll = reports.computePgReportsSnapshot({ pgId: 'all', periodMode: 'all' });
    // Demo fixtures: 3 PGs, 8 rooms, 18 beds (8 occupied, 10 vacant), 8 active tenants
    assert.equal(snapAll.scopedPgs.length, 3, 'Owner should see 3 demo PGs');
    assert.equal(snapAll.summary.totalRooms, 8);
    assert.equal(snapAll.summary.totalBeds, 18);
    assert.equal(snapAll.summary.occupiedBeds, 8);
    assert.equal(snapAll.summary.vacantBeds, 10);
    assert.equal(snapAll.summary.occupancyPercent, 44);
    assert.equal(snapAll.summary.activeTenants, 8);

    // Phase 4 Demo Bills: Nov 2026 Rahul (7000 paid 7000) + Priya (7500 paid 4500, rem 3000)
    assert.equal(snapAll.summary.totalRentBilled, 14500);
    assert.equal(snapAll.summary.totalRentCollected, 11500);
    assert.equal(snapAll.summary.totalOutstanding, 3000);

    // Advance Rent & Security Deposit strictly separate from Monthly Rent Collected (11500)
    assert.ok(snapAll.summary.advanceRentHeld > 0);
    assert.ok(snapAll.summary.securityDepositsHeld > 0);

    // Food preference distribution: With Food (Priya, Vikram, Rohit, Nitin, Karan = 5), Without Food (Rahul, Aman, Sneha = 3)
    assert.equal(snapAll.foodAndSharingInsights.withFoodCount, 5);
    assert.equal(snapAll.foodAndSharingInsights.withoutFoodCount, 3);
    assert.equal(snapAll.foodAndSharingInsights.withFoodPercent + snapAll.foodAndSharingInsights.withoutFoodPercent, 100);

    // Sharing occupancy checks
    const singleShare = snapAll.occupancyAnalytics.sharingWise.find(s => s.sharingType === 'Single');
    assert.equal(singleShare.totalBeds, 2);
    assert.equal(singleShare.occupiedBeds, 2);
    assert.equal(singleShare.occupancyPercent, 100);

    console.log('PASS [P5-1..3]: Multi-PG summary, occupancy %, food/sharing counts, and rent vs advance/deposit separation verified.');
  }

  // -----------------------------------------------------------------------
  // TEST 4-7: Previous Due Carry-Forward (No Double Count), Date Filtering, Refunds & Historical Rent Preservation
  // -----------------------------------------------------------------------
  {
    const { svc, reports } = loadPhase5Modules('owner-a');
    svc.state.pgProperties = [
      {
        id: 'pg-a1', ownerId: 'owner-a', name: 'Alpha PG', pgType: 'Boys', foodAvailability: 'Both',
        rentConfigVersion: 2,
        sharingConfigs: [
          { id: 'double', sharingName: 'Double', bedCount: 2, withFoodRent: 9000, withoutFoodRent: 7500 } // Price raised to 9000 in v2!
        ],
        isDeleted: false
      },
      {
        id: 'pg-a2', ownerId: 'owner-a', name: 'Beta PG', pgType: 'Girls', foodAvailability: 'With Food',
        rentConfigVersion: 1,
        sharingConfigs: [
          { id: 'single', sharingName: 'Single', bedCount: 1, withFoodRent: 10000, withoutFoodRent: 8000 }
        ],
        isDeleted: false
      },
      {
        id: 'pg-b1', ownerId: 'owner-other', name: 'Unauthorized Other Owner PG', pgType: 'Co-living', isDeleted: false
      },
      {
        id: 'pg-demo-stray', ownerId: 'demo-user-1', name: 'Stray Demo PG', isDemo: true, isDeleted: false
      }
    ];

    svc.state.pgRooms = [
      { id: 'r1', ownerId: 'owner-a', pgId: 'pg-a1', roomNumber: '101', floor: '1st', sharingType: 'Double', totalBeds: 2 },
      { id: 'r2', ownerId: 'owner-a', pgId: 'pg-a2', roomNumber: '201', floor: '1st', sharingType: 'Single', totalBeds: 1 },
      { id: 'rb', ownerId: 'owner-other', pgId: 'pg-b1', roomNumber: '999', floor: '9th', sharingType: 'Single', totalBeds: 1 }
    ];

    svc.state.pgBeds = [
      { id: 'b1', ownerId: 'owner-a', pgId: 'pg-a1', roomId: 'r1', roomNumber: '101', bedNumber: 'Bed 1', status: 'occupied', currentTenantId: 't1' },
      { id: 'b2', ownerId: 'owner-a', pgId: 'pg-a1', roomId: 'r1', roomNumber: '101', bedNumber: 'Bed 2', status: 'vacant', currentTenantId: null },
      { id: 'b3', ownerId: 'owner-a', pgId: 'pg-a2', roomId: 'r2', roomNumber: '201', bedNumber: 'Bed 1', status: 'inactive', currentTenantId: null },
      { id: 'bb', ownerId: 'owner-other', pgId: 'pg-b1', roomId: 'rb', roomNumber: '999', bedNumber: 'Bed 1', status: 'occupied', currentTenantId: 'tb' }
    ];

    svc.state.pgTenants = [
      {
        id: 't1', ownerId: 'owner-a', pgId: 'pg-a1', roomId: 'r1', bedId: 'b1', roomNumber: '101', bedNumber: 'Bed 1',
        name: 'Arjun Historical', mobile: '9988776655', email: 'arjun@gmail.com',
        documentNumber: 'SENSITIVE_AADHAAR_999988887777', // Must NEVER leak into reports/exports!
        sharingType: 'Double', foodPreference: 'With Food',
        applicableMonthlyRent: 7000, monthlyRent: 7000, status: 'active', moveInDate: '2026-10-01',
        advanceDueAmount: 7000, advancePaidAmount: 7000, advancePaymentStatus: 'paid',
        securityDepositAmount: 10000, securityDepositPaidAmount: 10000, securityDepositRefundable: true, securityDepositStatus: 'paid'
      },
      {
        id: 't-vacated', ownerId: 'owner-a', pgId: 'pg-a2', roomId: 'r2', bedId: 'b3', roomNumber: '201', bedNumber: 'Bed 1',
        name: 'Former Resident', mobile: '9111122222', sharingType: 'Single', foodPreference: 'Without Food',
        applicableMonthlyRent: 8000, monthlyRent: 8000, status: 'vacated', moveInDate: '2026-08-01',
        advanceDueAmount: 0, advancePaidAmount: 0,
        securityDepositAmount: 8000, securityDepositPaidAmount: 8000, securityDepositRefundedAmount: 8000, securityDepositStatus: 'paid'
      },
      {
        id: 'tb', ownerId: 'owner-other', pgId: 'pg-b1', roomId: 'rb', bedId: 'bb',
        name: 'Other Owner Tenant', mobile: '9000000000', applicableMonthlyRent: 99999, status: 'active'
      }
    ];

    // Oct 2026 (7000 billed, 5000 paid -> 2000 rem) + Nov 2026 (7000 currentRent + 2000 prevDue = 9000 totalPayable, 2000 paid -> 0 rem on Oct, 7000 rem on Nov!)
    svc.state.pgBills = [
      {
        id: 'bill-oct', billNumber: 'PGB-202610-0001', ownerId: 'owner-a', pgId: 'pg-a1', pgName: 'Alpha PG',
        roomId: 'r1', roomNumber: '101', bedId: 'b1', bedNumber: 'Bed 1', pgTenantId: 't1', tenantName: 'Arjun Historical',
        sharingType: 'Double', foodPreference: 'With Food', currentRent: 7000, previousDue: 0, totalPayable: 7000,
        paidAmount: 7000, remainingAmount: 0, paymentStatus: 'paid', billingMonth: '2026-10', billDate: '2026-10-01', status: 'active'
      },
      {
        id: 'bill-nov', billNumber: 'PGB-202611-0001', ownerId: 'owner-a', pgId: 'pg-a1', pgName: 'Alpha PG',
        roomId: 'r1', roomNumber: '101', bedId: 'b1', bedNumber: 'Bed 1', pgTenantId: 't1', tenantName: 'Arjun Historical',
        sharingType: 'Double', foodPreference: 'With Food', currentRent: 7000, previousDue: 2000, totalPayable: 9000,
        paidAmount: 2000, remainingAmount: 7000, paymentStatus: 'partial', billingMonth: '2026-11', billDate: '2026-11-01', status: 'active'
      },
      {
        id: 'bill-cancelled', billNumber: 'PGB-CANCEL', ownerId: 'owner-a', pgId: 'pg-a1', pgTenantId: 't1',
        currentRent: 50000, previousDue: 0, paidAmount: 0, billingMonth: '2026-11', billDate: '2026-11-05', status: 'cancelled'
      },
      {
        id: 'bill-other-owner', billNumber: 'PGB-OTHER', ownerId: 'owner-other', pgId: 'pg-b1', pgTenantId: 'tb',
        currentRent: 99999, previousDue: 0, paidAmount: 99999, billingMonth: '2026-11', billDate: '2026-11-01', status: 'active'
      }
    ];

    svc.state.pgPayments = [
      { id: 'p-adv', ownerId: 'owner-a', pgId: 'pg-a1', pgTenantId: 't1', paymentCategory: 'advance_rent', amount: 7000, paymentDate: '2026-10-01', paymentMethod: 'UPI', transactionReference: 'UTR-ADV-1' },
      { id: 'p-dep', ownerId: 'owner-a', pgId: 'pg-a1', pgTenantId: 't1', paymentCategory: 'security_deposit', amount: 10000, paymentDate: '2026-10-01', paymentMethod: 'UPI', transactionReference: 'UTR-DEP-1' },
      { id: 'p-dep2', ownerId: 'owner-a', pgId: 'pg-a2', pgTenantId: 't-vacated', paymentCategory: 'security_deposit', amount: 8000, paymentDate: '2026-08-01', paymentMethod: 'Cash' },
      { id: 'p-ref2', ownerId: 'owner-a', pgId: 'pg-a2', pgTenantId: 't-vacated', paymentCategory: 'security_deposit_refund', amount: 8000, paymentDate: '2026-10-15', paymentMethod: 'Bank Transfer', transactionReference: 'NEFT-REF-2' },
      { id: 'p-oct1', ownerId: 'owner-a', pgId: 'pg-a1', pgTenantId: 't1', pgBillId: 'bill-oct', paymentCategory: 'monthly_rent', amount: 5000, paymentDate: '2026-10-05', billingPeriod: '2026-10' },
      { id: 'p-nov1', ownerId: 'owner-a', pgId: 'pg-a1', pgTenantId: 't1', pgBillId: 'bill-nov', paymentCategory: 'monthly_rent', amount: 4000, paymentDate: '2026-11-06', billingPeriod: '2026-11' },
      // Intentional duplicate payment ID check + other owner payment
      { id: 'p-nov1', ownerId: 'owner-a', pgId: 'pg-a1', pgTenantId: 't1', pgBillId: 'bill-nov', paymentCategory: 'monthly_rent', amount: 4000, paymentDate: '2026-11-06', billingPeriod: '2026-11' },
      { id: 'p-other', ownerId: 'owner-other', pgId: 'pg-b1', pgTenantId: 'tb', paymentCategory: 'monthly_rent', amount: 99999, paymentDate: '2026-11-05' }
    ];

    // All-time check: verifies cross-owner & demo records excluded, previous due NOT double counted, duplicate payment deduped!
    const snap = reports.computePgReportsSnapshot({ pgId: 'all', periodMode: 'all' }, svc.state, { ownerId: 'owner-a', isDemo: false });
    assert.equal(snap.scopedPgs.length, 2, 'Cross-owner PG and stray demo PG must be blocked');
    assert.equal(snap.summary.totalRentBilled, 14000, 'Oct 7000 + Nov 7000 = 14000 (cancelled & other-owner excluded, no previousDue double count)');
    assert.equal(snap.summary.totalRentCollected, 9000, 'Actual monthly_rent = Oct 5000 + Nov 4000 = 9000 (deduped, advance/deposit excluded)');
    assert.equal(snap.summary.totalOutstanding, 5000, 'Oct 7000 paid + Nov 2000 paid = 9000 settled out of 14000 billed; remaining = 5000 without previousDue double count');

    // Outstanding Report verification
    assert.equal(snap.outstandingReport.rows.length, 1);
    assert.equal(snap.outstandingReport.rows[0].oldestPendingMonth, '2026-11');
    assert.equal(snap.outstandingReport.rows[0].lastPaymentDate, '2026-11-06');

    // Security deposit received vs refunded vs held balance (without inventing refunds)
    assert.equal(snap.securityDepositReport.totalDepositsReceived, 18000);
    assert.equal(snap.securityDepositReport.totalDepositsRefunded, 8000);
    assert.equal(snap.securityDepositReport.totalDepositsHeld, 10000);

    // Historical rent check: tenant stays at ₹7,000 despite PG v2 pricing ₹9,000
    const doubleShare = snap.foodAndSharingInsights.sharingDistribution.find(s => s.sharingType === 'Double');
    assert.equal(doubleShare.withFoodAvgActualRent, 7000, 'Must preserve historical applicableMonthlyRent ₹7,000');
    assert.equal(doubleShare.configuredWithFoodRent, 9000, 'Config reference stays separate for comparison');

    // Occupancy & Inactive beds/vacated tenants handling
    assert.equal(snap.occupancyAnalytics.summary.totalBeds, 3);
    assert.equal(snap.occupancyAnalytics.summary.occupiedBeds, 1);
    assert.equal(snap.occupancyAnalytics.summary.vacantBeds, 1);
    assert.equal(snap.occupancyAnalytics.summary.inactiveBeds, 1);
    assert.equal(snap.summary.activeTenants, 1, 'Vacated tenant excluded from active count');

    // Monthly date filter ('2026-10' only) respects paymentDate!
    const snapOct = reports.computePgReportsSnapshot({ pgId: 'all', periodMode: 'monthly', month: '2026-10' }, svc.state, { ownerId: 'owner-a', isDemo: false });
    assert.equal(snapOct.summary.totalRentBilled, 7000);
    assert.equal(snapOct.summary.totalRentCollected, 5000);

    // Yearly date filter ('2025' -> 0)
    const snap2025 = reports.computePgReportsSnapshot({ pgId: 'all', periodMode: 'yearly', year: '2025' }, svc.state, { ownerId: 'owner-a', isDemo: false });
    assert.equal(snap2025.summary.totalRentBilled, 0);
    assert.equal(snap2025.summary.totalRentCollected, 0);

    // Custom date range validation
    assert.throws(
      () => reports.computePgReportsSnapshot({ pgId: 'all', periodMode: 'custom', startDate: '2026-12-10', endDate: '2026-11-01' }, svc.state, { ownerId: 'owner-a', isDemo: false }),
      /cannot be after End Date/
    );

    // Custom date range valid ('2026-11-01'..'2026-11-30')
    const snapCustomNov = reports.computePgReportsSnapshot({ pgId: 'all', periodMode: 'custom', startDate: '2026-11-01', endDate: '2026-11-30' }, svc.state, { ownerId: 'owner-a', isDemo: false });
    assert.equal(snapCustomNov.summary.totalRentBilled, 7000);
    assert.equal(snapCustomNov.summary.totalRentCollected, 4000);

    // Direct cross-owner PG filter returns empty data
    const snapCross = reports.computePgReportsSnapshot({ pgId: 'pg-b1', periodMode: 'all' }, svc.state, { ownerId: 'owner-a', isDemo: false });
    assert.equal(snapCross.scopedPgs.length, 0);
    assert.equal(snapCross.summary.totalRentBilled, 0);

    // Tenant analytics filters + NO sensitive Aadhaar/PAN exposure
    const snapInactive = reports.computePgReportsSnapshot({ pgId: 'all', periodMode: 'all', tenantStatus: 'vacated' }, svc.state, { ownerId: 'owner-a', isDemo: false });
    assert.equal(snapInactive.tenantAnalytics.rows.length, 1);
    assert.equal(snapInactive.tenantAnalytics.rows[0].tenantName, 'Former Resident');
    assert.equal('documentNumber' in snap.tenantAnalytics.rows[0], false, 'Private ID number must not be exposed in tenant analytics rows');

    console.log('PASS [P5-4..10]: Previous due non-duplication, date filters (monthly/yearly/custom), refunds, historical rent, cross-owner guard, and privacy verified.');
  }

  // -----------------------------------------------------------------------
  // TEST 8: Excel & PDF Exports across all 7 Report Types
  // -----------------------------------------------------------------------
  {
    const { win, svc, reports, exp } = loadPhase5Modules('demo-user-1');
    win.__rentoraState.isDemoMode = true;
    svc.loadPgDemoData();
    const snap = reports.computePgReportsSnapshot({ pgId: 'all', periodMode: 'all' });
    const reportTypes = Object.keys(exp.REPORT_TITLES);
    assert.equal(reportTypes.length, 7, 'Must expose all 7 Phase 5 report export types');

    reportTypes.forEach(type => {
      const { wb, sheets, spec, bytes } = exp.buildPgReportWorkbook(type, snap, svc.state.pgSettings, mockXlsx);
      assert.ok(wb.SheetNames.length >= 1, `Excel workbook for ${type} must have >=1 sheet`);
      assert.ok(spec && spec.sheets.length >= 2, `Premium workbook ${type} must separate Executive Summary + detail sheet`);
      assert.ok(bytes && ArrayBuffer.isView(bytes) && bytes[0] === 0x50 && bytes[1] === 0x4B, `Compiled .xlsx for ${type} must have valid ZIP header`);
      const zipTxt = Buffer.from(bytes).toString('utf8');
      assert.ok(zipTxt.includes('xl/media/image1.png'), `${type} must embed Rentora logo`);
      assert.ok(zipTxt.includes('_xlnm.Print_Area') && zipTxt.includes('<headerFooter>'), `${type} must configure print area and headers/footers`);
      assert.ok(zipTxt.includes('xl/charts/chart1.xml'), `${type} must include editable OpenXML chart(s)`);
      const flatExcel = JSON.stringify(sheets);
      assert.ok(!flatExcel.includes('123456789012'), `Excel export ${type} must never contain private Aadhaar documentNumber`);
      assert.ok(!flatExcel.includes('ABCDE1234F'), `Excel export ${type} must never contain private PAN documentNumber`);
      assert.ok(!zipTxt.includes('123456789012') && !zipTxt.includes('ABCDE1234F'), `Compiled OOXML ${type} must never contain private ID numbers`);

      const pdfHtml = exp.buildPgReportPdfHtml(type, snap, svc.state.pgSettings);
      assert.ok(pdfHtml.includes('RENTORA PG MANAGEMENT'), `PDF ${type} must include Rentora branding`);
      assert.ok(pdfHtml.includes('Shree Krishna PG Group'), `PDF ${type} must include owner business details`);
      assert.ok(pdfHtml.includes('Security Deposits Held (Escrow — Not Rent Income)'), `PDF ${type} must highlight security deposit separation`);
      assert.ok(!pdfHtml.includes('NaN') && !pdfHtml.includes('undefined'), `PDF ${type} must not render NaN or undefined`);
      assert.ok(!pdfHtml.includes('123456789012'), `PDF ${type} must not leak private documentNumber`);
    });

    // Ensure filtered export reflects selected single PG only
    const snapRam = reports.computePgReportsSnapshot({ pgId: 'pg-demo-ram', periodMode: 'all' });
    const sheetsRam = exp.buildPgExcelSheets('tenant_wise', snapRam, svc.state.pgSettings);
    const flatRam = JSON.stringify(sheetsRam);
    assert.ok(flatRam.includes('Nitin Joshi') && !flatRam.includes('Rahul Sharma'), 'Single-PG export must scope strictly to Ram PG');

    console.log('PASS [P5-11..12]: All 7 Excel (.xlsx) and PDF on-demand report exports verified cleanly.');

    // -----------------------------------------------------------------------
    // TEST 9: PG Excel Workbook Review Improvements (All PG + Individual PG Ram PG)
    // -----------------------------------------------------------------------
    const mfAll = exp.buildPgReportWorkbook('monthly_financial', snap, svc.state.pgSettings, mockXlsx);
    const mfNames = mfAll.spec.sheets.map(s => s.sheet.name);
    assert.deepEqual(
      Array.from(mfNames),
      ['Executive Summary', 'Monthly Financial Report', 'Payment Collection Details', 'Outstanding Report', 'Advance Rent', 'Security Deposit'],
      'monthly_financial must contain Executive Summary + all 5 detail worksheets'
    );

    const mfZip = Buffer.from(mfAll.bytes).toString('utf8');
    // Executive Summary cross-sheet formula linkages (escaped XML &apos; in <f>)
    const hasLink = (s) => mfZip.includes(s) || mfZip.includes(s.replace(/'/g, '&apos;'));
    assert.ok(hasLink("'Monthly Financial Report'!$D$"), 'Executive Summary must link Rent Billed to Monthly Financial Report');
    assert.ok(hasLink("'Payment Collection Details'!$F$"), 'Executive Summary must link Rent Collected to Payment Collection Details');
    assert.ok(hasLink("'Outstanding Report'!$N$"), 'Executive Summary must link Outstanding Rent to Outstanding Report');
    assert.ok(hasLink("'Advance Rent'!$E$"), 'Executive Summary must link Advance Rent Held to Advance Rent');
    assert.ok(hasLink("'Security Deposit'!$G$"), 'Executive Summary must link Security Deposit Held to Security Deposit');

    // KPI Cards check
    assert.ok(mfZip.includes('Advance Rent Held') && mfZip.includes('Security Deposit Held') && mfZip.includes('Occupancy'), 'Executive Summary must include all required KPIs');

    // Payment Collection Details & Outstanding enriched fields check
    assert.equal(snap.paymentCollectionDetails.rows.length, 2, 'Demo All-PG has 2 monthly_rent payments');
    assert.equal(snap.paymentCollectionDetails.totalCollected, 11500);
    assert.ok(snap.outstandingReport.rows[0].dueDate, 'Outstanding row must expose dueDate');
    assert.equal(typeof snap.outstandingReport.rows[0].pendingDays, 'number', 'Outstanding row must expose pendingDays');
    assert.equal(snap.outstandingReport.rows[0].originalBillAmount, 7500);
    assert.equal(snap.outstandingReport.rows[0].totalPaid, 4500);
    assert.equal(snap.outstandingReport.rows[0].lastPaymentAmount, 4500);

    // Individual PG (Ram PG - 0 bills, 0 payments, ₹7,500 Advance, ₹13,500 Deposit): Empty Data Handling
    const mfRam = exp.buildPgReportWorkbook('monthly_financial', snapRam, svc.state.pgSettings, mockXlsx);
    const mfRamZip = Buffer.from(mfRam.bytes).toString('utf8');
    assert.ok(mfRamZip.includes('No monthly bills generated for selected period.'), 'Ram PG empty bills sheet must display explicit message');
    assert.ok(mfRamZip.includes('No monthly rent payment records found for selected PG and period.'), 'Ram PG empty payment sheet must display explicit message');
    assert.ok(mfRamZip.includes('No pending outstanding monthly rent balances for selected PG and period.'), 'Ram PG empty outstanding sheet must display explicit message');
    assert.ok(mfRamZip.includes('Nitin Joshi') && !mfRamZip.includes('Rahul Sharma'), 'Ram PG workbook must include Ram PG tenants only');

    // Multi-bill payment allocation preservation check
    svc.state.pgPayments.push({
      id: 'pgpay-split-test',
      receiptNumber: 'PGREC-SPLIT-1',
      ownerId: 'demo-user-1',
      pgId: 'pg-demo-krishna',
      pgTenantId: 'pgt-2',
      tenantName: 'Priya Kumari',
      roomNumber: '102',
      bedNumber: 'Bed 1',
      paymentCategory: 'monthly_rent',
      paymentMethod: 'Cash',
      paymentDate: '2026-11-15',
      amount: 3000,
      allocations: [
        { billId: 'pgbill-demo-2', billNumber: 'PGB-202611-0002', billingMonth: '2026-11', amount: 2000 },
        { billId: 'pgbill-demo-prior', billNumber: 'PGB-202610-0099', billingMonth: '2026-10', amount: 1000 }
      ]
    });
    const snapSplit = reports.computePgReportsSnapshot({ pgId: 'pg-demo-krishna', periodMode: 'all' });
    const splitRows = snapSplit.paymentCollectionDetails.rows.filter(r => r.paymentId === 'pgpay-split-test');
    assert.equal(splitRows.length, 2, 'Multi-bill FIFO payment must preserve per-bill allocation rows');
    assert.equal(splitRows.reduce((s, r) => s + r.amountReceived, 0), 3000, 'Split allocation rows must sum identically to payment amount');

    console.log('PASS [P5-13]: Payment Collection Details, enriched Outstanding/Advance/Deposit columns, linked KPIs & Empty PG handling verified.');

    // -----------------------------------------------------------------------
    // TEST 10: Continuous-Flow PDF Enhancements (All PG + Individual PG Ram PG)
    // -----------------------------------------------------------------------
    const pdfAll = exp.buildPgReportPdfHtml('monthly_financial', snap, svc.state.pgSettings);
    assert.ok(!pdfAll.includes('pg-pdf-page') && !pdfAll.includes('page-break-after:always'), 'All-PG PDF HTML must use natural continuous flow without forced section page breaks');
    assert.ok(pdfAll.includes('pg-pdf-root') && pdfAll.includes('display:table-header-group') && pdfAll.includes('page-break-after:avoid'), 'Continuous flow PDF must include repeating header & heading-safety CSS');
    assert.ok(pdfAll.includes('PG-Wise Property Breakdown'), 'All-PG PDF must include PG-Wise Breakdown section');
    assert.ok(pdfAll.includes('PG-Wise Rent Collection vs Outstanding Comparison'), 'All-PG PDF must include PG comparison chart');
    assert.ok(pdfAll.includes('Payment Collection Details'), 'All-PG PDF must include Payment Collection Details section');
    assert.ok(pdfAll.includes('Outstanding Rent Details'), 'All-PG PDF must include Outstanding Details section');
    assert.ok(pdfAll.includes('Advance Rent Details'), 'All-PG PDF must include Advance Rent Details section');
    assert.ok(pdfAll.includes('Security Deposit Details'), 'All-PG PDF must include Security Deposit Details section');
    assert.ok(!pdfAll.includes('123456789012') && !pdfAll.includes('ABCDE1234F'), 'PDF must never expose Aadhaar/PAN');

    const pdfRam = exp.buildPgReportPdfHtml('monthly_financial', snapRam, svc.state.pgSettings);
    assert.ok(!pdfRam.includes('pg-pdf-page') && !pdfRam.includes('page-break-after:always'), 'Ram PG PDF HTML must use natural continuous flow');
    assert.ok(!pdfRam.includes('PG-Wise Property Breakdown'), 'Individual PG PDF must omit PG-Wise Breakdown section');
    assert.ok(pdfRam.includes('No monthly bills were generated for this selected period.'), 'Individual PG PDF must display empty bills explanation');
    assert.ok(pdfRam.includes('No monthly rent payment records were found for this selected PG and reporting period.'), 'Individual PG PDF must display empty payments explanation');
    assert.ok(pdfRam.includes('Nitin Joshi') && !pdfRam.includes('Rahul Sharma'), 'Individual PG PDF must scope strictly to Ram PG tenants');

    console.log('PASS [P5-14]: Continuous-flow All-PG & Individual PG Ram PG PDF generation & empty-data handling verified.');
  }

  console.log('\nALL PG PHASE 5 REPORTS, ANALYTICS & EXPORT TESTS PASSED!');
})();
