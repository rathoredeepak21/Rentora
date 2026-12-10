/**
 * RENTORA PG MANAGEMENT MODULE - EXCEL (.xlsx) & ON-DEMAND PDF EXPORT (PHASE 5)
 * Generates all 7 Phase 5 PG reports without storing permanent PDFs or altering financial state.
 */

(function () {
  'use strict';

  const REPORT_TITLES = {
    monthly_financial: 'PG Monthly Financial Report',
    tenant_wise: 'PG Tenant-Wise Analytics Report',
    pg_wise: 'PG-Wise Comparison Report',
    occupancy: 'PG Bed & Room Occupancy Report',
    outstanding: 'PG Outstanding Rent Dues Report',
    advance_rent: 'PG Advance Rent Ledger Report',
    security_deposit: 'PG Security Deposit Escrow Report'
  };

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatInr(n) {
    return `₹${Number(n || 0).toLocaleString('en-IN')}`;
  }

  function describeScopeLabel(snapshot) {
    const f = (snapshot && snapshot.filters) || {};
    const pgs = (snapshot && snapshot.scopedPgs) || [];
    const pgLabel = f.pgId === 'all'
      ? `All PG Properties (${pgs.length})`
      : ((pgs[0] && pgs[0].name) || 'Selected PG');

    let periodLabel = 'All Time';
    if (f.periodMode === 'monthly') periodLabel = `Month: ${f.month}`;
    else if (f.periodMode === 'yearly') periodLabel = `Year: ${f.year}`;
    else if (f.periodMode === 'custom') periodLabel = `Range: ${f.startDate || 'Start'} to ${f.endDate || 'End'}`;

    return { pgLabel, periodLabel };
  }

  function numCell(v) {
    return { v: Number(v || 0), t: 'n', z: '₹#,##0' };
  }

  function intCell(v) {
    return { v: Number(v || 0), t: 'n', z: '#,##0' };
  }

  function strCell(v) {
    return { v: String(v == null ? '' : v), t: 's' };
  }

  function calcCols(rows) {
    const maxCols = rows.reduce((m, r) => Math.max(m, r.length), 0);
    const widths = [];
    for (let c = 0; c < maxCols; c++) {
      let maxLen = 12;
      for (let r = 0; r < rows.length; r++) {
        const cell = rows[r][c];
        const raw = cell && typeof cell === 'object' ? String(cell.v ?? '') : String(cell ?? '');
        // Skip very long title banner rows for column sizing
        if (r > 3 && raw.length > maxLen) maxLen = Math.min(34, raw.length + 3);
      }
      widths.push({ wch: maxLen });
    }
    return widths;
  }

  function headerBannerRows(reportType, snapshot, settings) {
    const title = REPORT_TITLES[reportType] || 'PG Report';
    const { pgLabel, periodLabel } = describeScopeLabel(snapshot);
    const ownerName = (settings && settings.businessName) || 'Rentora PG Management';
    const phone = (settings && settings.phone) ? ` • ${settings.phone}` : '';
    const genDate = new Date().toISOString().slice(0, 10);

    return [
      [strCell(`Rentora PG Management — ${title}`)],
      [strCell(`Business / Owner: ${ownerName}${phone}`), strCell(`Scope: ${pgLabel}`)],
      [strCell(`Period Filter: ${periodLabel}`), strCell(`Generated Date: ${genDate}`)],
      []
    ];
  }

  function buildPgExcelSheets(reportType, snapshot, settings) {
    if (!snapshot) throw new Error('Report snapshot is required for Excel export.');
    const type = REPORT_TITLES[reportType] ? reportType : 'monthly_financial';
    const banner = headerBannerRows(type, snapshot, settings);
    const sheets = [];

    const s = snapshot.summary;
    const payDet = snapshot.paymentCollectionDetails || { rows: [], totalCollected: s.totalRentCollected, count: 0 };

    if (type === 'monthly_financial') {
      const m = snapshot.monthlyCollection;
      const rows = [
        ...banner,
        [strCell('Billing Month'), strCell('Period Label'), strCell('Bills Generated'), strCell('Rent Billed (₹)'), strCell('Rent Collected (₹)'), strCell('Outstanding (₹)'), strCell('Paid'), strCell('Partial'), strCell('Unpaid')],
        ...(m.months.length > 0
          ? m.months.map(x => [
              strCell(x.billingMonth), strCell(x.label), intCell(x.billCount),
              numCell(x.billedAmount), numCell(x.collectedAmount), numCell(x.outstandingAmount),
              intCell(x.paidCount), intCell(x.partialCount), intCell(x.unpaidCount)
            ])
          : [[strCell('No monthly bills generated for selected period.')]]),
        [],
        [strCell('TOTAL'), strCell('All Filtered Months'), intCell(m.totals.billCount), numCell(m.totals.billedAmount), numCell(m.totals.collectedAmount), numCell(m.totals.outstandingAmount), intCell(m.totals.paidCount), intCell(m.totals.partialCount), intCell(m.totals.unpaidCount)]
      ];
      sheets.push({ name: 'Monthly Financial', rows, cols: calcCols(rows) });

      const payRowsSheet = [
        ...banner,
        [strCell('Tenant Name'), strCell('PG Name'), strCell('Room No.'), strCell('Bed No.'), strCell('Payment Date'), strCell('Amount Received (₹)'), strCell('Payment Method'), strCell('UTR / Transaction Reference'), strCell('Related Bill Month')],
        ...(payDet.rows.length > 0
          ? payDet.rows.map(r => [
              strCell(r.tenantName), strCell(r.pgName), strCell(r.roomNumber), strCell(r.bedNumber),
              strCell(r.paymentDate), numCell(r.amountReceived), strCell(r.paymentMethod),
              strCell(r.transactionReference), strCell(r.relatedBillMonth)
            ])
          : [[strCell('No monthly rent payment records found for selected PG and period.')]]),
        [],
        [strCell('TOTAL COLLECTED'), strCell(`${payDet.rows.length} Payment(s)`), strCell(''), strCell(''), strCell(''), numCell(payDet.totalCollected), strCell(''), strCell(''), strCell('')]
      ];
      sheets.push({ name: 'Payment Collection Details', rows: payRowsSheet, cols: calcCols(payRowsSheet) });

      const out = snapshot.outstandingReport;
      const outRowsSheet = [
        ...banner,
        [strCell('Tenant Name'), strCell('Contact'), strCell('PG Property'), strCell('Room & Bed'), strCell('Oldest Pending Month'), strCell('Due Date'), strCell('Pending Days'), strCell('Last Payment Date'), strCell('Last Payment Amount (₹)'), strCell('Original Bill Amount (₹)'), strCell('Total Paid (₹)'), strCell('Bills Due'), strCell('Status'), strCell('Remaining Outstanding (₹)')],
        ...(out.rows.length > 0
          ? out.rows.map(r => [
              strCell(r.tenantName), strCell(r.contact), strCell(r.pgName),
              strCell(`Room ${r.roomNumber} • ${r.bedNumber}`), strCell(r.oldestPendingMonth),
              strCell(r.dueDate || '—'), intCell(r.pendingDays || 0), strCell(r.lastPaymentDate),
              numCell(r.lastPaymentAmount || 0), numCell(r.originalBillAmount || 0),
              numCell(r.totalPaid || 0), intCell(r.unpaidBillsCount), strCell(r.paymentStatus), numCell(r.outstandingAmount)
            ])
          : [[strCell('No pending outstanding monthly rent balances for selected PG and period.')]]),
        [],
        [strCell('TOTAL OUTSTANDING'), strCell(`${out.tenantsCount} Tenant(s)`), strCell(''), strCell(''), strCell(''), strCell(''), strCell(''), strCell(''), strCell(''), numCell(out.totalOriginalBillAmount || 0), numCell(out.totalPaidAmount || 0), strCell(''), strCell(''), numCell(out.totalOutstanding)]
      ];
      sheets.push({ name: 'Outstanding Dues', rows: outRowsSheet, cols: calcCols(outRowsSheet) });

      const adv = snapshot.advanceRentReport;
      const advRowsSheet = [
        ...banner,
        [strCell('Tenant Name'), strCell('PG Property'), strCell('Room & Bed'), strCell('Expected Advance (₹)'), strCell('Advance Rent Received (₹)'), strCell('Advance Rent Utilized (₹)'), strCell('Remaining Advance Balance (₹)'), strCell('Transaction Date'), strCell('Payment Method'), strCell('Reference / UTR'), strCell('Status')],
        ...(adv.rows.length > 0
          ? adv.rows.map(r => [
              strCell(r.tenantName), strCell(r.pgName), strCell(`Room ${r.roomNumber} • ${r.bedNumber}`),
              numCell(r.expectedAdvance), numCell(r.advancePaid), numCell(r.advanceUtilizedNumeric || 0),
              numCell(r.remainingAdvanceBalance ?? r.advancePaid), strCell(r.transactionDate || r.lastPaymentDate),
              strCell(r.paymentMethod), strCell(r.transactionReference), strCell(r.advanceStatus)
            ])
          : [[strCell('No advance rent records found for selected PG and period.')]]),
        [],
        [strCell('TOTAL ADVANCE RENT'), strCell(`${adv.rows.length} Tenant(s)`), strCell(''), numCell(adv.totalAdvanceExpected), numCell(adv.totalAdvanceHeld), numCell(adv.totalAdvanceUtilized || 0), numCell(adv.totalRemainingAdvanceBalance ?? adv.totalAdvanceHeld), strCell(''), strCell(''), strCell(''), strCell('')]
      ];
      sheets.push({ name: 'Advance Rent', rows: advRowsSheet, cols: calcCols(advRowsSheet) });

      const dep = snapshot.securityDepositReport;
      const depRowsSheet = [
        ...banner,
        [strCell('Tenant Name'), strCell('PG Property'), strCell('Room & Bed'), strCell('Expected Deposit (₹)'), strCell('Security Deposit Collected (₹)'), strCell('Amount Refunded (₹)'), strCell('Current Deposit Liability (₹)'), strCell('Collection Date'), strCell('Refund Date'), strCell('Refundable'), strCell('Status'), strCell('Reference / UTR')],
        ...(dep.rows.length > 0
          ? dep.rows.map(r => [
              strCell(r.tenantName), strCell(r.pgName), strCell(`Room ${r.roomNumber} • ${r.bedNumber}`),
              numCell(r.depositExpected), numCell(r.amountReceived), numCell(r.amountRefunded), numCell(r.remainingDepositBalance),
              strCell(r.collectionDate || r.lastPaymentDate), strCell(r.refundDate || 'Not Refunded'),
              strCell(r.refundable ? 'Yes' : 'Non-Refundable'), strCell(r.status), strCell(r.transactionReference)
            ])
          : [[strCell('No security deposit records found for selected PG and period.')]]),
        [],
        [strCell('TOTAL SECURITY DEPOSITS'), strCell(`${dep.rows.length} Tenant(s)`), strCell('Escrow Only — NOT Rent Income'), strCell(''), numCell(dep.totalDepositsReceived), numCell(dep.totalDepositsRefunded), numCell(dep.totalDepositsHeld), strCell(''), strCell(''), strCell(''), strCell(''), strCell('')]
      ];
      sheets.push({ name: 'Security Deposits', rows: depRowsSheet, cols: calcCols(depRowsSheet) });

      const sepRows = [
        ...banner,
        [strCell('Financial Category'), strCell('Amount (₹)'), strCell('Classification Notes')],
        [strCell('Monthly Rent Billed'), numCell(s.totalRentBilled), strCell('Actual monthly bills generated (excludes previous due double count)')],
        [strCell('Monthly Rent Collected'), numCell(s.totalRentCollected), strCell('Actual monthly_rent payments in period')],
        [strCell('Outstanding Monthly Rent'), numCell(s.totalOutstanding), strCell('Unpaid monthly bill balances')],
        [strCell('Advance Rent Held (Separate)'), numCell(s.advanceRentHeld), strCell('Separate category — excluded from monthly rent collection')],
        [strCell('Security Deposits Held (Escrow)'), numCell(s.securityDepositsHeld), strCell('Refundable liability — NOT rental income')]
      ];
      sheets.push({ name: 'Category Separation', rows: sepRows, cols: calcCols(sepRows) });
    } else if (type === 'tenant_wise') {
      const ta = snapshot.tenantAnalytics;
      const rows = [
        ...banner,
        [strCell('Tenant Name'), strCell('Contact'), strCell('PG Property'), strCell('Room & Bed'), strCell('Sharing Type'), strCell('Food Preference'), strCell('Monthly Rent (₹)'), strCell('Advance Status'), strCell('Deposit Status'), strCell('Billed Rent (₹)'), strCell('Rent Paid (₹)'), strCell('Outstanding (₹)'), strCell('Status')],
        ...ta.rows.map(r => [
          strCell(r.tenantName), strCell(r.contact), strCell(r.pgName),
          strCell(`Room ${r.roomNumber} • ${r.bedNumber}`), strCell(r.sharingType), strCell(r.foodPreference),
          numCell(r.applicableMonthlyRent), strCell(r.advanceStatus), strCell(r.depositStatus),
          numCell(r.totalMonthlyRentBilled), numCell(r.totalRentPaid), numCell(r.outstandingBalance), strCell(r.tenantStatus)
        ]),
        [],
        [strCell('TOTAL'), strCell(`${ta.rows.length} Tenant(s)`), strCell(''), strCell(''), strCell(''), strCell(''), numCell(ta.totals.applicableMonthlyRent), strCell(''), strCell(''), numCell(ta.totals.totalMonthlyRentBilled), numCell(ta.totals.totalRentPaid), numCell(ta.totals.outstandingBalance), strCell('')]
      ];
      sheets.push({ name: 'Tenant Analytics', rows, cols: calcCols(rows) });
    } else if (type === 'pg_wise') {
      const pgRows = snapshot.occupancyAnalytics.pgWise || [];
      const rows = [
        ...banner,
        [strCell('PG Property'), strCell('PG Type'), strCell('Food Plan'), strCell('Rooms'), strCell('Total Beds'), strCell('Occupied'), strCell('Vacant'), strCell('Occupancy %'), strCell('Active Tenants'), strCell('Rent Billed (₹)'), strCell('Rent Collected (₹)'), strCell('Outstanding (₹)'), strCell('Advance Held (₹)'), strCell('Deposits Held (₹)')],
        ...pgRows.map(p => [
          strCell(p.pgName), strCell(p.pgType), strCell(p.foodAvailability),
          intCell(p.totalRooms), intCell(p.totalBeds), intCell(p.occupiedBeds), intCell(p.vacantBeds),
          strCell(`${p.occupancyPercent}%`), intCell(p.activeTenants),
          numCell(p.monthlyRentBilled), numCell(p.monthlyRentCollected), numCell(p.outstandingAmount),
          numCell(p.advanceRentHeld), numCell(p.securityDepositsHeld)
        ]),
        [],
        [
          strCell('TOTAL'), strCell(`${pgRows.length} PG(s)`), strCell(''),
          intCell(pgRows.reduce((s, p) => s + p.totalRooms, 0)),
          intCell(pgRows.reduce((s, p) => s + p.totalBeds, 0)),
          intCell(pgRows.reduce((s, p) => s + p.occupiedBeds, 0)),
          intCell(pgRows.reduce((s, p) => s + p.vacantBeds, 0)),
          strCell(`${snapshot.summary.occupancyPercent}%`),
          intCell(pgRows.reduce((s, p) => s + p.activeTenants, 0)),
          numCell(pgRows.reduce((s, p) => s + p.monthlyRentBilled, 0)),
          numCell(pgRows.reduce((s, p) => s + p.monthlyRentCollected, 0)),
          numCell(pgRows.reduce((s, p) => s + p.outstandingAmount, 0)),
          numCell(pgRows.reduce((s, p) => s + p.advanceRentHeld, 0)),
          numCell(pgRows.reduce((s, p) => s + p.securityDepositsHeld, 0))
        ]
      ];
      sheets.push({ name: 'PG-Wise Summary', rows, cols: calcCols(rows) });
    } else if (type === 'occupancy') {
      const occ = snapshot.occupancyAnalytics;
      const roomRows = [
        ...banner,
        [strCell('PG Property'), strCell('Room No.'), strCell('Floor'), strCell('Sharing Type'), strCell('Total Beds'), strCell('Occupied Beds'), strCell('Vacant Beds'), strCell('Inactive Beds'), strCell('Occupancy %')],
        ...occ.roomWise.map(r => [
          strCell(r.pgName), strCell(r.roomNumber), strCell(r.floor), strCell(r.sharingType),
          intCell(r.totalBeds), intCell(r.occupiedBeds), intCell(r.vacantBeds), intCell(r.inactiveBeds), strCell(`${r.occupancyPercent}%`)
        ]),
        [],
        [strCell('TOTAL'), strCell(`${occ.roomWise.length} Room(s)`), strCell(''), strCell(''), intCell(occ.summary.totalBeds), intCell(occ.summary.occupiedBeds), intCell(occ.summary.vacantBeds), intCell(occ.summary.inactiveBeds), strCell(`${occ.summary.occupancyPercent}%`)]
      ];
      sheets.push({ name: 'Room Occupancy', rows: roomRows, cols: calcCols(roomRows) });

      const shareRows = [
        ...banner,
        [strCell('Sharing Type'), strCell('Rooms'), strCell('Total Beds'), strCell('Occupied Beds'), strCell('Vacant Beds'), strCell('Occupancy %')],
        ...occ.sharingWise.map(s => [
          strCell(s.sharingType), intCell(s.roomsCount), intCell(s.totalBeds), intCell(s.occupiedBeds), intCell(s.vacantBeds), strCell(`${s.occupancyPercent}%`)
        ])
      ];
      sheets.push({ name: 'Sharing Occupancy', rows: shareRows, cols: calcCols(shareRows) });
    } else if (type === 'outstanding') {
      const out = snapshot.outstandingReport;
      const rows = [
        ...banner,
        [strCell('Tenant Name'), strCell('Contact'), strCell('PG Property'), strCell('Room & Bed'), strCell('Oldest Pending Month'), strCell('Due Date'), strCell('Pending Days'), strCell('Last Payment Date'), strCell('Last Payment Amount (₹)'), strCell('Original Bill Amount (₹)'), strCell('Total Paid (₹)'), strCell('Unpaid Bills'), strCell('Payment Status'), strCell('Remaining Outstanding (₹)')],
        ...(out.rows.length > 0
          ? out.rows.map(r => [
              strCell(r.tenantName), strCell(r.contact), strCell(r.pgName),
              strCell(`Room ${r.roomNumber} • ${r.bedNumber}`), strCell(r.oldestPendingMonth),
              strCell(r.dueDate || '—'), intCell(r.pendingDays || 0), strCell(r.lastPaymentDate),
              numCell(r.lastPaymentAmount || 0), numCell(r.originalBillAmount || 0),
              numCell(r.totalPaid || 0), intCell(r.unpaidBillsCount), strCell(r.paymentStatus), numCell(r.outstandingAmount)
            ])
          : [[strCell('No pending outstanding monthly rent balances for selected PG and period.')]]),
        [],
        [strCell('TOTAL OUTSTANDING'), strCell(`${out.tenantsCount} Tenant(s)`), strCell(''), strCell(''), strCell(''), strCell(''), strCell(''), strCell(''), strCell(''), numCell(out.totalOriginalBillAmount || 0), numCell(out.totalPaidAmount || 0), strCell(''), strCell(''), numCell(out.totalOutstanding)]
      ];
      sheets.push({ name: 'Outstanding Dues', rows, cols: calcCols(rows) });
    } else if (type === 'advance_rent') {
      const adv = snapshot.advanceRentReport;
      const rows = [
        ...banner,
        [strCell('Tenant Name'), strCell('PG Property'), strCell('Room & Bed'), strCell('Expected Advance (₹)'), strCell('Advance Rent Received (₹)'), strCell('Advance Rent Utilized (₹)'), strCell('Remaining Advance Balance (₹)'), strCell('Transaction Date'), strCell('Payment Method'), strCell('Reference / UTR'), strCell('Status')],
        ...(adv.rows.length > 0
          ? adv.rows.map(r => [
              strCell(r.tenantName), strCell(r.pgName), strCell(`Room ${r.roomNumber} • ${r.bedNumber}`),
              numCell(r.expectedAdvance), numCell(r.advancePaid), numCell(r.advanceUtilizedNumeric || 0),
              numCell(r.remainingAdvanceBalance ?? r.advancePaid), strCell(r.transactionDate || r.lastPaymentDate),
              strCell(r.paymentMethod), strCell(r.transactionReference), strCell(r.advanceStatus)
            ])
          : [[strCell('No advance rent records found for selected PG and period.')]]),
        [],
        [strCell('TOTAL ADVANCE RENT'), strCell(`${adv.rows.length} Tenant(s)`), strCell(''), numCell(adv.totalAdvanceExpected), numCell(adv.totalAdvanceHeld), numCell(adv.totalAdvanceUtilized || 0), numCell(adv.totalRemainingAdvanceBalance ?? adv.totalAdvanceHeld), strCell(''), strCell(''), strCell(''), strCell('Separate from Monthly Rent')]
      ];
      sheets.push({ name: 'Advance Rent', rows, cols: calcCols(rows) });
    } else if (type === 'security_deposit') {
      const dep = snapshot.securityDepositReport;
      const rows = [
        ...banner,
        [strCell('Tenant Name'), strCell('PG Property'), strCell('Room & Bed'), strCell('Expected Deposit (₹)'), strCell('Security Deposit Collected (₹)'), strCell('Amount Refunded (₹)'), strCell('Current Deposit Liability (₹)'), strCell('Collection Date'), strCell('Refund Date'), strCell('Refundable'), strCell('Status'), strCell('Reference / UTR')],
        ...(dep.rows.length > 0
          ? dep.rows.map(r => [
              strCell(r.tenantName), strCell(r.pgName), strCell(`Room ${r.roomNumber} • ${r.bedNumber}`),
              numCell(r.depositExpected), numCell(r.amountReceived), numCell(r.amountRefunded), numCell(r.remainingDepositBalance),
              strCell(r.collectionDate || r.lastPaymentDate), strCell(r.refundDate || 'Not Refunded'),
              strCell(r.refundable ? 'Yes' : 'Non-Refundable'), strCell(r.status), strCell(r.transactionReference)
            ])
          : [[strCell('No security deposit records found for selected PG and period.')]]),
        [],
        [strCell('TOTAL SECURITY DEPOSITS'), strCell(`${dep.rows.length} Tenant(s)`), strCell('Escrow Only — NOT Rent Income'), strCell(''), numCell(dep.totalDepositsReceived), numCell(dep.totalDepositsRefunded), numCell(dep.totalDepositsHeld), strCell(''), strCell(''), strCell(''), strCell(''), strCell('')]
      ];
      sheets.push({ name: 'Security Deposits', rows, cols: calcCols(rows) });
    }

    return sheets;
  }

  function getExcelEngine() {
    if (typeof window !== 'undefined' && window.RentoraExcelEngine) return window.RentoraExcelEngine;
    if (typeof require === 'function') {
      try { return require('../assets/js/rentora-excel-engine.js'); } catch (_) {}
    }
    return null;
  }

  function buildPgPremiumWorkbookSpec(reportType, snapshot, settings, engineOverride) {
    if (!snapshot) throw new Error('Report snapshot is required for Excel export.');
    const eng = engineOverride || getExcelEngine();
    if (!eng) throw new Error('RentoraExcelEngine is not loaded.');

    const type = REPORT_TITLES[reportType] ? reportType : 'monthly_financial';
    const title = REPORT_TITLES[type];
    const { pgLabel, periodLabel } = describeScopeLabel(snapshot);
    const ownerName = (settings && settings.businessName) || 'Rentora PG Management';
    const phone = (settings && settings.phone) ? ` • ${settings.phone}` : '';
    const genTime = new Date().toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    const s = snapshot.summary;
    const mc = snapshot.monthlyCollection;
    const payDet = snapshot.paymentCollectionDetails || { rows: [], totalCollected: s.totalRentCollected, count: 0 };
    const outRep = snapshot.outstandingReport;
    const advRep = snapshot.advanceRentReport;
    const depRep = snapshot.securityDepositReport;
    const occ = snapshot.occupancyAnalytics;
    const ta = snapshot.tenantAnalytics;
    const fi = snapshot.foodAndSharingInsights;

    const coverBase = {
      brand: 'RENTORA PG MANAGEMENT',
      title,
      subtitle: `${ownerName}${phone}  •  Premium Business Analytics`,
      scopeLabel: pgLabel,
      periodLabel,
      generatedAt: genTime
    };

    const detailSheets = [];
    const links = {
      rentBilled: null,
      rentCollected: null,
      outstanding: null,
      advanceExpected: null,
      advanceHeld: null,
      advanceUtilized: null,
      advanceBalance: null,
      depositCollected: null,
      depositRefunded: null,
      depositHeld: null,
      activeTenants: null,
      occupiedBeds: null,
      vacantBeds: null
    };
    const chartMeta = {
      monthlyDataStart: 7,
      monthlyDataEnd: 7,
      pgDataStart: 7,
      pgDataEnd: 7,
      shareDataStart: 7,
      shareDataEnd: 7
    };

    function addMonthlyFinancialSheet() {
      const mSheet = eng.createSheetBuilder('Monthly Financial Report', {
        orientation: 'landscape',
        colWidths: [15, 18, 13, 18, 18, 18, 11, 11, 11]
      });
      mSheet.addCover({ ...coverBase, title: 'Monthly Financial Breakdown', spanCols: 9 });
      mSheet.addSectionHeading('Month-Wise Rent Billed, Collected & Bill Counts', 9);
      const tbl = mSheet.addTable({
        headers: [
          { label: 'Month Code' }, { label: 'Period Label' }, { label: 'Bills', format: 'number', sumFormula: true },
          { label: 'Rent Billed (₹)', format: 'currency', sumFormula: true },
          { label: 'Rent Collected (₹)', format: 'currency', tone: 'green', sumFormula: true },
          { label: 'Outstanding (₹)', format: 'currency', tone: 'red', sumFormula: true },
          { label: 'Paid', format: 'number', sumFormula: true },
          { label: 'Partial', format: 'number', sumFormula: true },
          { label: 'Unpaid', format: 'number', sumFormula: true }
        ],
        rows: mc.months.map(x => [x.billingMonth, x.label, x.billCount, x.billedAmount, x.collectedAmount, x.outstandingAmount, x.paidCount, x.partialCount, x.unpaidCount]),
        totalsRow: ['TOTAL', 'All Filtered Months', null, null, null, null, null, null, null],
        emptyMessage: 'No monthly bills generated for selected period.',
        freezeHeader: true
      });
      mSheet.sheet.printArea = `A1:I${mSheet.getRow()}`;
      detailSheets.push(mSheet);
      links.rentBilled = `'Monthly Financial Report'!$D$${tbl.totalRow}`;
      if (!links.rentCollected) links.rentCollected = `'Monthly Financial Report'!$E$${tbl.totalRow}`;
      links.outstanding = `'Monthly Financial Report'!$F$${tbl.totalRow}`;
      chartMeta.monthlyDataStart = tbl.dataStartRow;
      chartMeta.monthlyDataEnd = tbl.dataEndRow;
    }

    function addPaymentCollectionSheet() {
      const paySheet = eng.createSheetBuilder('Payment Collection Details', {
        orientation: 'landscape',
        colWidths: [20, 18, 11, 11, 14, 17, 15, 22, 16, 36]
      });
      paySheet.addCover({ ...coverBase, title: 'Payment Collection Details (Monthly Rent)', spanCols: 10 });
      paySheet.addSectionHeading(`Recorded Rent Payments & Bill Allocations (${payDet.rows.length} Entry/Entries)`, 10);
      const tbl = paySheet.addTable({
        headers: [
          { label: 'Tenant Name' }, { label: 'PG Name' }, { label: 'Room No.' }, { label: 'Bed No.' },
          { label: 'Payment Date' }, { label: 'Amount Received (₹)', format: 'currency', tone: 'green', sumFormula: true },
          { label: 'Payment Method' }, { label: 'UTR / Transaction Reference' },
          { label: 'Related Bill Month' }, { label: 'Receipt / Bill Ref' }
        ],
        rows: payDet.rows.map(r => [
          r.tenantName, r.pgName, r.roomNumber, r.bedNumber, r.paymentDate,
          r.amountReceived, r.paymentMethod, r.transactionReference,
          r.relatedBillMonth, `${r.receiptNumber} (${r.billNumber})`
        ]),
        totalsRow: ['TOTAL COLLECTED', `${payDet.rows.length} Record(s)`, '', '', '', null, '', '', '', ''],
        emptyMessage: 'No monthly rent payment records found for selected PG and period.',
        freezeHeader: true
      });
      paySheet.sheet.printArea = `A1:J${paySheet.getRow()}`;
      detailSheets.push(paySheet);
      links.rentCollected = `'Payment Collection Details'!$F$${tbl.totalRow}`;
    }

    function addOutstandingSheet() {
      const oSheet = eng.createSheetBuilder('Outstanding Report', {
        orientation: 'landscape',
        colWidths: [19, 13, 18, 16, 13, 13, 11, 13, 15, 15, 14, 10, 11, 17]
      });
      oSheet.addCover({ ...coverBase, title: 'Outstanding Rent Report', spanCols: 14 });
      oSheet.addSectionHeading(`Tenant-Wise Pending Rent Balances (${outRep.tenantsCount} Tenant(s))`, 14);
      const tbl = oSheet.addTable({
        headers: [
          { label: 'Tenant Name' }, { label: 'Contact' }, { label: 'PG Property' }, { label: 'Room & Bed' },
          { label: 'Oldest Pending' }, { label: 'Due Date' }, { label: 'Pending Days', format: 'number' },
          { label: 'Last Payment Date' }, { label: 'Last Payment Amt (₹)', format: 'currency' },
          { label: 'Original Bill (₹)', format: 'currency', sumFormula: true },
          { label: 'Total Paid (₹)', format: 'currency', tone: 'green', sumFormula: true },
          { label: 'Bills Due', format: 'number', sumFormula: true },
          { label: 'Status', format: 'status' },
          { label: 'Remaining Outstanding (₹)', format: 'currency', tone: 'red', sumFormula: true }
        ],
        rows: outRep.rows.map(r => [
          r.tenantName, r.contact, r.pgName, `Room ${r.roomNumber} • ${r.bedNumber}`,
          r.oldestPendingMonth, r.dueDate || '—', Number(r.pendingDays || 0), r.lastPaymentDate,
          Number(r.lastPaymentAmount || 0), Number(r.originalBillAmount || 0),
          Number(r.totalPaid || 0), Number(r.unpaidBillsCount || 0), r.paymentStatus, Number(r.outstandingAmount || 0)
        ]),
        totalsRow: ['TOTAL OUTSTANDING', `${outRep.tenantsCount} Tenant(s)`, '', '', '', '', '', '', '', null, null, null, '', null],
        emptyMessage: 'No pending outstanding monthly rent balances for selected PG and period.',
        freezeHeader: true
      });
      oSheet.sheet.printArea = `A1:N${oSheet.getRow()}`;
      detailSheets.push(oSheet);
      links.outstanding = `'Outstanding Report'!$N$${tbl.totalRow}`;
    }

    function addAdvanceRentSheet() {
      const aSheet = eng.createSheetBuilder('Advance Rent', {
        orientation: 'landscape',
        colWidths: [20, 18, 17, 15, 17, 16, 18, 14, 14, 18, 12]
      });
      aSheet.addCover({ ...coverBase, title: 'Advance Rent Report (Separate Category)', spanCols: 11 });
      aSheet.addSectionHeading(`Advance Rent Held, Utilization & Payment Methods (${advRep.rows.length} Tenant(s))`, 11);
      const tbl = aSheet.addTable({
        headers: [
          { label: 'Tenant Name' }, { label: 'PG Property' }, { label: 'Room & Bed' },
          { label: 'Expected Advance (₹)', format: 'currency', sumFormula: true },
          { label: 'Advance Rent Received (₹)', format: 'currency', tone: 'green', sumFormula: true },
          { label: 'Advance Rent Utilized (₹)', format: 'currency', sumFormula: true },
          { label: 'Remaining Advance Balance (₹)', format: 'currency', sumFormula: true },
          { label: 'Transaction Date' }, { label: 'Payment Method' },
          { label: 'Reference / UTR' }, { label: 'Status', format: 'status' }
        ],
        rows: advRep.rows.map(r => [
          r.tenantName, r.pgName, `Room ${r.roomNumber} • ${r.bedNumber}`,
          r.expectedAdvance, r.advancePaid, r.advanceUtilizedNumeric || 0,
          r.remainingAdvanceBalance ?? r.advancePaid, r.transactionDate || r.lastPaymentDate,
          r.paymentMethod, r.transactionReference, r.advanceStatus
        ]),
        totalsRow: ['TOTAL ADVANCE RENT', `${advRep.rows.length} Tenant(s)`, '', null, null, null, null, '', '', '', 'Separate'],
        emptyMessage: 'No advance rent records found for selected PG and period.',
        freezeHeader: true
      });
      aSheet.sheet.printArea = `A1:K${aSheet.getRow()}`;
      detailSheets.push(aSheet);
      links.advanceExpected = `'Advance Rent'!$D$${tbl.totalRow}`;
      links.advanceHeld = `'Advance Rent'!$E$${tbl.totalRow}`;
      links.advanceUtilized = `'Advance Rent'!$F$${tbl.totalRow}`;
      links.advanceBalance = `'Advance Rent'!$G$${tbl.totalRow}`;
    }

    function addSecurityDepositSheet() {
      const dSheet = eng.createSheetBuilder('Security Deposit', {
        orientation: 'landscape',
        colWidths: [20, 18, 20, 15, 17, 15, 18, 14, 14, 12, 12, 18]
      });
      dSheet.addCover({ ...coverBase, title: 'Security Deposit Escrow Report (Not Rental Income)', spanCols: 12 });
      dSheet.addSectionHeading(`Security Deposit Escrow Liability & Refund Ledger (${depRep.rows.length} Tenant(s))`, 12);
      const tbl = dSheet.addTable({
        headers: [
          { label: 'Tenant Name' }, { label: 'PG Property' }, { label: 'Room & Bed' },
          { label: 'Expected Deposit (₹)', format: 'currency', sumFormula: true },
          { label: 'Security Deposit Collected (₹)', format: 'currency', tone: 'green', sumFormula: true },
          { label: 'Amount Refunded (₹)', format: 'currency', sumFormula: true },
          { label: 'Current Deposit Liability (₹)', format: 'currency', sumFormula: true },
          { label: 'Collection Date' }, { label: 'Refund Date' },
          { label: 'Refundable' }, { label: 'Status', format: 'status' }, { label: 'Reference / UTR' }
        ],
        rows: depRep.rows.map(r => [
          r.tenantName, r.pgName, `Room ${r.roomNumber} • ${r.bedNumber}`,
          r.depositExpected, r.amountReceived, r.amountRefunded, r.remainingDepositBalance,
          r.collectionDate || r.lastPaymentDate, r.refundDate || 'Not Refunded',
          r.refundable ? 'Yes' : 'Non-Refundable', r.status, r.transactionReference
        ]),
        totalsRow: ['TOTAL DEPOSITS', `${depRep.rows.length} Tenant(s)`, 'Escrow Liability Only', null, null, null, null, '', '', '', '', ''],
        emptyMessage: 'No security deposit records found for selected PG and period.',
        freezeHeader: true
      });
      dSheet.sheet.printArea = `A1:L${dSheet.getRow()}`;
      detailSheets.push(dSheet);
      links.depositCollected = `'Security Deposit'!$E$${tbl.totalRow}`;
      links.depositRefunded = `'Security Deposit'!$F$${tbl.totalRow}`;
      links.depositHeld = `'Security Deposit'!$G$${tbl.totalRow}`;
    }

    // Build all relevant detail tabs first so Executive Summary can reference exact live formula coordinates
    if (type === 'monthly_financial') {
      addMonthlyFinancialSheet();
      addPaymentCollectionSheet();
      addOutstandingSheet();
      addAdvanceRentSheet();
      addSecurityDepositSheet();
    } else if (type === 'outstanding') {
      addOutstandingSheet();
      addPaymentCollectionSheet();
    } else if (type === 'advance_rent') {
      addAdvanceRentSheet();
    } else if (type === 'security_deposit') {
      addSecurityDepositSheet();
    } else if (type === 'tenant_wise') {
      const tSheet = eng.createSheetBuilder('Tenant-wise Report', {
        orientation: 'landscape',
        colWidths: [22, 14, 20, 18, 14, 15, 16, 14, 14, 16, 16, 16, 12]
      });
      tSheet.addCover({ ...coverBase, title: 'Tenant-Wise Financial & Plan Report', spanCols: 13 });
      tSheet.addSectionHeading(`Tenant Analytics (${ta.rows.length} Tenant(s) — Historical applicableMonthlyRent Preserved)`, 13);
      const tTbl = tSheet.addTable({
        headers: [
          { label: 'Tenant Name' }, { label: 'Contact' }, { label: 'PG Property' }, { label: 'Room & Bed' },
          { label: 'Sharing' }, { label: 'Food Plan' }, { label: 'Monthly Rent (₹)', format: 'currency', sumFormula: true },
          { label: 'Advance Status', format: 'status' }, { label: 'Deposit Status', format: 'status' },
          { label: 'Billed Rent (₹)', format: 'currency', sumFormula: true },
          { label: 'Rent Paid (₹)', format: 'currency', tone: 'green', sumFormula: true },
          { label: 'Outstanding (₹)', format: 'currency', tone: 'red', sumFormula: true },
          { label: 'Status', format: 'status' }
        ],
        rows: ta.rows.map(r => [
          r.tenantName, r.contact, r.pgName, `Room ${r.roomNumber} • ${r.bedNumber}`,
          r.sharingType, r.foodPreference, r.applicableMonthlyRent, r.advanceStatus, r.depositStatus,
          r.totalMonthlyRentBilled, r.totalRentPaid, r.outstandingBalance, r.tenantStatus
        ]),
        totalsRow: ['TOTAL', `${ta.rows.length} Tenant(s)`, '', '', '', '', null, '', '', null, null, null, ''],
        emptyMessage: 'No tenant records matched the selected PG and filter criteria.',
        freezeHeader: true
      });
      tSheet.sheet.printArea = `A1:M${tSheet.getRow()}`;
      detailSheets.push(tSheet);
      links.rentBilled = `'Tenant-wise Report'!$J$${tTbl.totalRow}`;
      links.rentCollected = `'Tenant-wise Report'!$K$${tTbl.totalRow}`;
      links.outstanding = `'Tenant-wise Report'!$L$${tTbl.totalRow}`;
    } else if (type === 'pg_wise') {
      const pSheet = eng.createSheetBuilder('PG-wise Report', {
        orientation: 'landscape',
        colWidths: [24, 13, 14, 10, 11, 11, 11, 13, 13, 16, 16, 16, 16, 16]
      });
      pSheet.addCover({ ...coverBase, title: 'PG-Wise Occupancy & Revenue Comparison', spanCols: 14 });
      pSheet.addSectionHeading(`All Scoped PG Properties (${occ.pgWise.length})`, 14);
      const pTbl = pSheet.addTable({
        headers: [
          { label: 'PG Property' }, { label: 'Type' }, { label: 'Food Plan' },
          { label: 'Rooms', format: 'number', sumFormula: true }, { label: 'Beds', format: 'number', sumFormula: true },
          { label: 'Occupied', format: 'number', sumFormula: true }, { label: 'Vacant', format: 'number', sumFormula: true },
          { label: 'Occ %', format: 'percent' }, { label: 'Tenants', format: 'number', sumFormula: true },
          { label: 'Billed (₹)', format: 'currency', sumFormula: true },
          { label: 'Collected (₹)', format: 'currency', tone: 'green', sumFormula: true },
          { label: 'Outstanding (₹)', format: 'currency', tone: 'red', sumFormula: true },
          { label: 'Advance Held (₹)', format: 'currency', sumFormula: true },
          { label: 'Deposits Held (₹)', format: 'currency', sumFormula: true }
        ],
        rows: occ.pgWise.map(p => [
          p.pgName, p.pgType, p.foodAvailability, p.totalRooms, p.totalBeds, p.occupiedBeds, p.vacantBeds,
          p.occupancyPercent, p.activeTenants, p.monthlyRentBilled, p.monthlyRentCollected, p.outstandingAmount,
          p.advanceRentHeld, p.securityDepositsHeld
        ]),
        totalsRow: ['TOTAL', `${occ.pgWise.length} PG(s)`, '', null, null, null, null, `${s.occupancyPercent}%`, null, null, null, null, null, null],
        emptyMessage: 'No PG property records matched the selected filter criteria.',
        freezeHeader: true
      });
      pSheet.sheet.printArea = `A1:N${pSheet.getRow()}`;
      detailSheets.push(pSheet);
      chartMeta.pgDataStart = pTbl.dataStartRow;
      chartMeta.pgDataEnd = pTbl.dataEndRow;
      links.rentBilled = `'PG-wise Report'!$J$${pTbl.totalRow}`;
      links.rentCollected = `'PG-wise Report'!$K$${pTbl.totalRow}`;
      links.outstanding = `'PG-wise Report'!$L$${pTbl.totalRow}`;
      links.advanceHeld = `'PG-wise Report'!$M$${pTbl.totalRow}`;
      links.depositHeld = `'PG-wise Report'!$N$${pTbl.totalRow}`;
      links.activeTenants = `'PG-wise Report'!$I$${pTbl.totalRow}`;
      links.occupiedBeds = `'PG-wise Report'!$F$${pTbl.totalRow}`;
      links.vacantBeds = `'PG-wise Report'!$G$${pTbl.totalRow}`;
    } else if (type === 'occupancy') {
      const occSheet = eng.createSheetBuilder('Occupancy Report', {
        orientation: 'landscape',
        colWidths: [22, 13, 16, 15, 12, 12, 12, 12, 14]
      });
      occSheet.addCover({ ...coverBase, title: 'Sharing-Type & Room-Wise Occupancy', spanCols: 9 });
      occSheet.addSectionHeading('Sharing-Type Occupancy Summary', 9);
      const shareTbl = occSheet.addTable({
        headers: [
          { label: 'Sharing Type' }, { label: 'Rooms', format: 'number', sumFormula: true },
          { label: 'Total Beds', format: 'number', sumFormula: true }, { label: 'Occupied', format: 'number', sumFormula: true },
          { label: 'Vacant', format: 'number', sumFormula: true }, { label: 'Occupancy %', format: 'percent' }
        ],
        rows: occ.sharingWise.map(x => [x.sharingType, x.roomsCount, x.totalBeds, x.occupiedBeds, x.vacantBeds, x.occupancyPercent]),
        totalsRow: ['TOTAL', null, null, null, null, `${occ.summary.occupancyPercent}%`],
        emptyMessage: 'No sharing configurations or beds found for selected PG.',
        autoFilter: false
      });
      occSheet.addSectionHeading(`Room-Wise Bed Occupancy (${occ.roomWise.length} Rooms)`, 9);
      occSheet.addTable({
        headers: [
          { label: 'PG Property' }, { label: 'Room No.' }, { label: 'Floor' }, { label: 'Sharing Type' },
          { label: 'Total Beds', format: 'number', sumFormula: true }, { label: 'Occupied', format: 'number', sumFormula: true },
          { label: 'Vacant', format: 'number', sumFormula: true }, { label: 'Inactive', format: 'number', sumFormula: true },
          { label: 'Occupancy %', format: 'percent' }
        ],
        rows: occ.roomWise.map(r => [r.pgName, r.roomNumber, r.floor, r.sharingType, r.totalBeds, r.occupiedBeds, r.vacantBeds, r.inactiveBeds, r.occupancyPercent]),
        totalsRow: ['TOTAL', `${occ.roomWise.length} Room(s)`, '', '', null, null, null, null, `${occ.summary.occupancyPercent}%`],
        emptyMessage: 'No rooms found for selected PG.'
      });
      occSheet.sheet.printArea = `A1:I${occSheet.getRow()}`;
      detailSheets.push(occSheet);
      chartMeta.shareDataStart = shareTbl.dataStartRow;
      chartMeta.shareDataEnd = shareTbl.dataEndRow;
      links.occupiedBeds = `'Occupancy Report'!$D$${shareTbl.totalRow}`;
      links.vacantBeds = `'Occupancy Report'!$E$${shareTbl.totalRow}`;
    }

    // -----------------------------------------------------------------------
    // WORKSHEET 1: EXECUTIVE SUMMARY (Linked KPIs + Separation + Real Charts)
    // -----------------------------------------------------------------------
    const exec = eng.createSheetBuilder('Executive Summary', {
      orientation: 'landscape',
      fitToHeight: 1,
      colWidths: [34, 18, 16, 16, 16, 16, 16, 16]
    });
    exec.addCover({ ...coverBase, spanCols: 8 });

    if (type === 'advance_rent') {
      exec.addKpiCards([
        { label: 'Advance Rent Held', value: advRep.totalAdvanceHeld, formula: links.advanceHeld, currency: true, theme: 'Blue' },
        { label: 'Advance Rent Utilized', value: advRep.totalAdvanceUtilized || 0, formula: links.advanceUtilized, currency: true, theme: 'Orange' },
        { label: 'Remaining Balance Held', value: advRep.totalRemainingAdvanceBalance ?? advRep.totalAdvanceHeld, formula: links.advanceBalance, currency: true, theme: 'Purple' },
        { label: 'Active Tenants', value: s.activeTenants, theme: 'Green' }
      ], 2);
      exec.addSectionHeading('Advance Rent vs Monthly Rent Separation (Audit Basis)', 8);
      const advSepTbl = exec.addTable({
        headers: [
          { label: 'Financial Category' },
          { label: 'Amount (₹)', format: 'currency', tone: 'green' },
          { label: 'Accounting Classification', span: 6 }
        ],
        rows: [
          ['Monthly Rent Collected (Period)', s.totalRentCollected, 'Operating Rental Income (monthly_rent)'],
          ['Advance Rent Held (Separate)', { f: links.advanceHeld, v: advRep.totalAdvanceHeld }, 'Linked to Advance Rent sheet — Excluded from Monthly Rent Collection'],
          ['Advance Remaining Unpaid Due', advRep.totalAdvanceRemaining, 'Unpaid Advance Balance on Allocated Beds']
        ],
        autoFilter: false
      });
      if ((s.totalRentCollected + advRep.totalAdvanceHeld + advRep.totalAdvanceRemaining) > 0) {
        const chartRowStart = advSepTbl.lastRow + 1;
        exec.addChart({
          type: 'bar',
          currency: true,
          title: 'Monthly Rent Collected vs Advance Rent Held',
          anchor: { col: 0, row: chartRowStart, colEnd: 4, rowEnd: chartRowStart + 13 },
          categoriesRange: `'Executive Summary'!$A$${advSepTbl.dataStartRow}:$A$${advSepTbl.dataEndRow}`,
          series: [{ name: 'Amount (₹)', valuesRange: `'Executive Summary'!$B$${advSepTbl.dataStartRow}:$B$${advSepTbl.dataEndRow}`, color: '2563EB' }]
        });
        if ((advRep.totalAdvanceHeld + advRep.totalAdvanceRemaining) > 0) {
          exec.addChart({
            type: 'doughnut',
            currency: true,
            title: 'Advance Rent Collected vs Remaining Due',
            anchor: { col: 4, row: chartRowStart, colEnd: 8, rowEnd: chartRowStart + 13 },
            categoriesRange: `'Executive Summary'!$A$${advSepTbl.dataStartRow + 1}:$A$${advSepTbl.dataEndRow}`,
            series: [{ name: 'Advance Balance (₹)', valuesRange: `'Executive Summary'!$B$${advSepTbl.dataStartRow + 1}:$B$${advSepTbl.dataEndRow}` }],
            sliceColors: ['10B981', 'F59E0B'],
            sliceCount: 2
          });
        }
      } else {
        exec.addNote('No advance rent records found for selected PG and period (all figures verified at ₹0).', 8);
      }
      exec.addNote('Strict Separation: Advance Rent is tracked separately and NEVER added to Monthly Rental Income.', 8);
    } else if (type === 'security_deposit') {
      exec.addKpiCards([
        { label: 'Deposits Collected', value: depRep.totalDepositsReceived, formula: links.depositCollected, currency: true, theme: 'Blue' },
        { label: 'Refunds Recorded', value: depRep.totalDepositsRefunded, formula: links.depositRefunded, currency: true, theme: 'Orange' },
        { label: 'Current Deposit Liability', value: depRep.totalDepositsHeld, formula: links.depositHeld, currency: true, theme: 'Purple' },
        { label: 'Active Tenants', value: s.activeTenants, theme: 'Green' }
      ], 2);
      exec.addSectionHeading('Escrow Deposit Liability Breakdown (NOT Rental Income)', 8);
      const depSplitTbl = exec.addTable({
        headers: [
          { label: 'Deposit Ledger Line' },
          { label: 'Amount (₹)', format: 'currency' },
          { label: 'Accounting Rule', span: 6 }
        ],
        rows: [
          ['Current Deposit Liability (Held)', { f: links.depositHeld, v: depRep.totalDepositsHeld }, 'Refundable Tenant Liability — Linked to Security Deposit sheet'],
          ['Recorded Security Deposit Refunds', { f: links.depositRefunded, v: depRep.totalDepositsRefunded }, 'Verified Refund Transactions Only']
        ],
        autoFilter: false
      });
      if ((depRep.totalDepositsHeld + depRep.totalDepositsRefunded) > 0) {
        exec.addChart({
          type: 'doughnut',
          currency: true,
          title: 'Security Deposit Held vs Refunded',
          anchor: { col: 0, row: depSplitTbl.lastRow + 1, colEnd: 5, rowEnd: depSplitTbl.lastRow + 14 },
          categoriesRange: `'Executive Summary'!$A$${depSplitTbl.dataStartRow}:$A$${depSplitTbl.dataEndRow}`,
          series: [{ name: 'Security Deposit Balance', valuesRange: `'Executive Summary'!$B$${depSplitTbl.dataStartRow}:$B$${depSplitTbl.dataEndRow}` }],
          sliceColors: ['7C3AED', 'F59E0B'],
          sliceCount: 2
        });
      } else {
        exec.addNote('No security deposit records found for selected PG and period (all figures verified at ₹0).', 8);
      }
      exec.addNote('Strict Policy: Security Deposits are held strictly in escrow and are NEVER included in Monthly Rental Income.', 8);
    } else {
      exec.addKpiCards([
        { label: 'Rent Billed', value: s.totalRentBilled, formula: links.rentBilled, currency: true, theme: 'Blue' },
        { label: 'Rent Collected', value: s.totalRentCollected, formula: links.rentCollected, currency: true, theme: 'Green' },
        { label: 'Outstanding Rent', value: s.totalOutstanding, formula: links.outstanding, currency: true, theme: 'Red' },
        { label: 'Advance Rent Held', value: s.advanceRentHeld, formula: links.advanceHeld, currency: true, theme: 'Purple' }
      ], 2);
      exec.addKpiCards([
        { label: 'Active Tenants', value: s.activeTenants, formula: links.activeTenants, theme: 'Blue' },
        { label: 'Occupancy', value: `${s.occupancyPercent}% (${s.occupiedBeds}/${s.totalBeds})`, theme: 'Purple' },
        { label: 'Occupied / Vacant Beds', value: `${s.occupiedBeds} / ${s.vacantBeds}`, theme: 'Orange' },
        { label: 'Security Deposit Held', value: s.securityDepositsHeld, formula: links.depositHeld, currency: true, theme: 'Green' }
      ], 2);

      exec.addSectionHeading('Financial Separation & Operational Summary', 8);
      const sepTbl = exec.addTable({
        headers: [
          { label: 'Metric / Category' },
          { label: 'Value / Amount (₹)', format: 'currency' },
          { label: 'Policy & Calculation Rule', span: 6 }
        ],
        rows: [
          ['Monthly Rent Billed', links.rentBilled ? { f: links.rentBilled, v: s.totalRentBilled } : s.totalRentBilled, 'Actual monthly bills generated (no previous-due double count)'],
          ['Monthly Rent Collected', links.rentCollected ? { f: links.rentCollected, v: s.totalRentCollected } : s.totalRentCollected, 'Actual monthly_rent payments in selected period'],
          ['Outstanding Monthly Rent', links.outstanding ? { f: links.outstanding, v: s.totalOutstanding } : s.totalOutstanding, 'Unpaid monthly bill balances (FIFO reconciled)'],
          ['Advance Rent Held (Separate)', links.advanceHeld ? { f: links.advanceHeld, v: s.advanceRentHeld } : s.advanceRentHeld, 'Separate advance ledger — excluded from monthly rent collection'],
          ['Security Deposits Held (Escrow)', links.depositHeld ? { f: links.depositHeld, v: s.securityDepositsHeld } : s.securityDepositsHeld, 'Escrow liability — NEVER counted as rental income']
        ],
        autoFilter: false
      });

      if (type === 'monthly_financial' || type === 'outstanding') {
        if (mc.months.length === 0 && payDet.rows.length === 0) {
          exec.addNote('No monthly bills generated and no monthly rent payments recorded for selected PG and period. Advance Rent and Security Deposit balances remain preserved above.', 8);
          if ((s.advanceRentHeld + s.securityDepositsHeld) > 0) {
            const chartRowStart = exec.getRow();
            exec.addChart({
              type: 'bar',
              currency: true,
              title: 'PG Financial Summary (Rent vs Advance vs Security Deposit)',
              anchor: { col: 0, row: chartRowStart, colEnd: 8, rowEnd: chartRowStart + 12 },
              categoriesRange: `'Executive Summary'!$A$${sepTbl.dataStartRow}:$A$${sepTbl.dataEndRow}`,
              series: [{ name: 'Amount (₹)', valuesRange: `'Executive Summary'!$B$${sepTbl.dataStartRow}:$B$${sepTbl.dataEndRow}`, color: '2563EB' }]
            });
          }
        } else {
          const billStatusTbl = exec.addTable({
            headers: [
              { label: 'Status / Metric' },
              { label: 'Amount (₹)', format: 'currency' },
              { label: 'Financial Classification', span: 6 }
            ],
            rows: [
              ['Collected Rent', links.rentCollected ? { f: links.rentCollected, v: s.totalRentCollected } : s.totalRentCollected, 'Actual monthly_rent payments received in period'],
              ['Outstanding Rent', links.outstanding ? { f: links.outstanding, v: s.totalOutstanding } : s.totalOutstanding, 'Pending unpaid balance across generated monthly bills']
            ],
            autoFilter: false
          });
          const chartRowStart = Math.max(sepTbl.lastRow, billStatusTbl.lastRow) + 1;
          if (mc.months.length > 0 && type === 'monthly_financial') {
            exec.addChart({
              type: 'bar',
              currency: true,
              title: 'Monthly Rent Collection Trend (Billed vs Collected)',
              anchor: { col: 0, row: chartRowStart, colEnd: 4, rowEnd: chartRowStart + 13 },
              categoriesRange: `'Monthly Financial Report'!$B$${chartMeta.monthlyDataStart}:$B$${chartMeta.monthlyDataEnd}`,
              series: [
                { name: 'Rent Billed', valuesRange: `'Monthly Financial Report'!$D$${chartMeta.monthlyDataStart}:$D$${chartMeta.monthlyDataEnd}`, color: '2563EB' },
                { name: 'Rent Collected', valuesRange: `'Monthly Financial Report'!$E$${chartMeta.monthlyDataStart}:$E$${chartMeta.monthlyDataEnd}`, color: '10B981' }
              ]
            });
          }
          if ((s.totalRentCollected + s.totalOutstanding) > 0) {
            exec.addChart({
              type: 'doughnut',
              currency: true,
              title: 'Collected vs Outstanding Rent Split',
              anchor: { col: mc.months.length > 0 && type === 'monthly_financial' ? 4 : 0, row: chartRowStart, colEnd: 8, rowEnd: chartRowStart + 13 },
              categoriesRange: `'Executive Summary'!$A$${billStatusTbl.dataStartRow}:$A$${billStatusTbl.dataEndRow}`,
              series: [{ name: 'Amount (₹)', valuesRange: `'Executive Summary'!$B$${billStatusTbl.dataStartRow}:$B$${billStatusTbl.dataEndRow}` }],
              sliceColors: ['10B981', 'EF4444'],
              sliceCount: 2
            });
          }
        }
      } else if (type === 'tenant_wise') {
        const paidCnt = ta.rows.filter(r => r.paymentStatus === 'paid').length;
        const partCnt = ta.rows.filter(r => r.paymentStatus === 'partial').length;
        const unpCnt = ta.rows.filter(r => r.paymentStatus === 'unpaid').length;
        const foodChartTbl = exec.addTable({
          headers: [
            { label: 'Insight Category' },
            { label: 'Tenants Count', format: 'number' },
            { label: 'Classification', span: 6 }
          ],
          rows: [
            ['With Food', fi.withFoodCount, 'Food Preference (Active)'],
            ['Without Food', fi.withoutFoodCount, 'Food Preference (Active)'],
            ['Paid', paidCnt, 'Tenant Payment Status'],
            ['Partial', partCnt, 'Tenant Payment Status'],
            ['Unpaid', unpCnt, 'Tenant Payment Status']
          ],
          autoFilter: false
        });
        const rBase = foodChartTbl.dataStartRow;
        const chartRowStart = foodChartTbl.lastRow + 1;
        if ((fi.withFoodCount + fi.withoutFoodCount) > 0) {
          exec.addChart({
            type: 'doughnut',
            currency: false,
            title: 'Food Preference Distribution',
            anchor: { col: 0, row: chartRowStart, colEnd: 4, rowEnd: chartRowStart + 13 },
            categoriesRange: `'Executive Summary'!$A$${rBase}:$A$${rBase + 1}`,
            series: [{ name: 'Tenants', valuesRange: `'Executive Summary'!$B$${rBase}:$B$${rBase + 1}` }],
            sliceColors: ['10B981', '2563EB'],
            sliceCount: 2
          });
        }
        if ((paidCnt + partCnt + unpCnt) > 0) {
          exec.addChart({
            type: 'doughnut',
            currency: false,
            title: 'Tenant Payment Status Distribution',
            anchor: { col: 4, row: chartRowStart, colEnd: 8, rowEnd: chartRowStart + 13 },
            categoriesRange: `'Executive Summary'!$A$${rBase + 2}:$A$${rBase + 4}`,
            series: [{ name: 'Tenants', valuesRange: `'Executive Summary'!$B$${rBase + 2}:$B$${rBase + 4}` }],
            sliceColors: ['10B981', 'F59E0B', 'EF4444'],
            sliceCount: 3
          });
        }
      } else if (type === 'occupancy') {
        const occRows = [
          ['Occupied Beds', links.occupiedBeds ? { f: links.occupiedBeds, v: occ.summary.occupiedBeds } : occ.summary.occupiedBeds, 'Active tenant bed allocations'],
          ['Vacant Beds', links.vacantBeds ? { f: links.vacantBeds, v: occ.summary.vacantBeds } : occ.summary.vacantBeds, 'Ready-to-occupy beds available']
        ];
        if (occ.summary.inactiveBeds > 0) {
          occRows.push(['Inactive Beds', occ.summary.inactiveBeds, 'Temporarily out-of-service / maintenance']);
        }
        const occHelper = exec.addTable({
          headers: [
            { label: 'Bed Status' },
            { label: 'Beds Count', format: 'number' },
            { label: 'Operational Meaning', span: 6 }
          ],
          rows: occRows,
          autoFilter: false
        });
        const chartRowStart = occHelper.lastRow + 1;
        if ((occ.summary.occupiedBeds + occ.summary.vacantBeds + occ.summary.inactiveBeds) > 0) {
          exec.addChart({
            type: 'doughnut',
            currency: false,
            title: 'Occupancy Distribution (Beds)',
            anchor: { col: 0, row: chartRowStart, colEnd: 4, rowEnd: chartRowStart + 13 },
            categoriesRange: `'Executive Summary'!$A$${occHelper.dataStartRow}:$A$${occHelper.dataEndRow}`,
            series: [{ name: 'Beds', valuesRange: `'Executive Summary'!$B$${occHelper.dataStartRow}:$B$${occHelper.dataEndRow}` }],
            sliceColors: ['10B981', 'F59E0B', '94A3B8'],
            sliceCount: occRows.length
          });
        }
        if (occ.sharingWise.length > 0) {
          exec.addChart({
            type: 'bar',
            currency: false,
            title: 'Sharing-Type Bed Occupancy',
            anchor: { col: 4, row: chartRowStart, colEnd: 8, rowEnd: chartRowStart + 13 },
            categoriesRange: `'Occupancy Report'!$A$${chartMeta.shareDataStart}:$A$${chartMeta.shareDataEnd}`,
            series: [
              { name: 'Occupied Beds', valuesRange: `'Occupancy Report'!$D$${chartMeta.shareDataStart}:$D$${chartMeta.shareDataEnd}`, color: '10B981' },
              { name: 'Vacant Beds', valuesRange: `'Occupancy Report'!$E$${chartMeta.shareDataStart}:$E$${chartMeta.shareDataEnd}`, color: 'F59E0B' }
            ]
          });
        }
      } else if (type === 'pg_wise' && occ.pgWise.length > 0) {
        const chartRowStart = sepTbl.lastRow + 1;
        exec.addChart({
          type: 'bar',
          currency: true,
          title: 'PG-Wise Monthly Rent Billed vs Collected',
          anchor: { col: 0, row: chartRowStart, colEnd: 4, rowEnd: chartRowStart + 14 },
          categoriesRange: `'PG-wise Report'!$A$${chartMeta.pgDataStart}:$A$${chartMeta.pgDataEnd}`,
          series: [
            { name: 'Rent Billed', valuesRange: `'PG-wise Report'!$J$${chartMeta.pgDataStart}:$J$${chartMeta.pgDataEnd}`, color: '2563EB' },
            { name: 'Rent Collected', valuesRange: `'PG-wise Report'!$K$${chartMeta.pgDataStart}:$K$${chartMeta.pgDataEnd}`, color: '10B981' },
            { name: 'Outstanding', valuesRange: `'PG-wise Report'!$L$${chartMeta.pgDataStart}:$L$${chartMeta.pgDataEnd}`, color: 'EF4444' }
          ]
        });
        exec.addChart({
          type: 'bar',
          currency: false,
          title: 'PG-Wise Occupied vs Vacant Beds',
          anchor: { col: 4, row: chartRowStart, colEnd: 8, rowEnd: chartRowStart + 14 },
          categoriesRange: `'PG-wise Report'!$A$${chartMeta.pgDataStart}:$A$${chartMeta.pgDataEnd}`,
          series: [
            { name: 'Occupied Beds', valuesRange: `'PG-wise Report'!$F$${chartMeta.pgDataStart}:$F$${chartMeta.pgDataEnd}`, color: '10B981' },
            { name: 'Vacant Beds', valuesRange: `'PG-wise Report'!$G$${chartMeta.pgDataStart}:$G$${chartMeta.pgDataEnd}`, color: 'F59E0B' }
          ]
        });
      }
    }

    exec.sheet.printArea = `A1:H${Math.max(exec.getRow(), 28)}`;
    const sheets = [exec, ...detailSheets];
    return { title, sheets };
  }

  function buildPgReportWorkbook(reportType, snapshot, settings, xlsxLib) {
    const sheets = buildPgExcelSheets(reportType, snapshot, settings);
    const eng = getExcelEngine();
    const spec = eng ? buildPgPremiumWorkbookSpec(reportType, snapshot, settings, eng) : null;
    const bytes = spec && eng ? eng.compileWorkbookToBytes(spec) : null;

    const X = xlsxLib || (typeof XLSX !== 'undefined' ? XLSX : (typeof window !== 'undefined' ? window.XLSX : null));
    let wb = null;
    if (X && X.utils) {
      wb = X.utils.book_new();
      sheets.forEach(s => {
        const ws = X.utils.aoa_to_sheet(s.rows);
        if (s.cols) ws['!cols'] = s.cols;
        X.utils.book_append_sheet(wb, ws, String(s.name).slice(0, 31));
      });
    } else if (spec) {
      // Compatible sheet name listing even when SheetJS CDN is absent
      wb = { SheetNames: spec.sheets.map(s => s.sheet.name), Sheets: {} };
    }
    return { wb, sheets, spec, bytes };
  }

  function downloadPgExcelReport(reportType, snapshot, settings) {
    const { pgLabel, periodLabel } = describeScopeLabel(snapshot);
    const safePg = pgLabel.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_');
    const safePeriod = periodLabel.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_');
    const filename = `Rentora_PG_${reportType}_${safePg}_${safePeriod}.xlsx`;

    const eng = getExcelEngine();
    if (eng) {
      const spec = buildPgPremiumWorkbookSpec(reportType, snapshot, settings, eng);
      eng.exportWorkbook(spec, filename);
    } else {
      const { wb } = buildPgReportWorkbook(reportType, snapshot, settings);
      XLSX.writeFile(wb, filename);
    }
    if (typeof window !== 'undefined' && typeof window.showRentoraToast === 'function') {
      window.showRentoraToast(`Exported ${filename}`, 'success');
    }
    return filename;
  }

  function renderPdfTable(headers, bodyRows, footerRow, emptyMsg, fontSizePx) {
    const fz = fontSizePx || 9.4;
    const ths = headers.map(h => `<th style="padding:5px 4px;text-align:${h.align || 'left'};background:#F1F5F9;color:#334155;font-size:${Math.max(8, fz - 1.1)}px;font-weight:700;text-transform:uppercase;border-bottom:1.5px solid #CBD5E1;${h.nowrap ? 'white-space:nowrap;' : ''}">${escapeHtml(h.label)}</th>`).join('');
    const trs = bodyRows.length > 0
      ? bodyRows.map((cols, rIdx) => `<tr style="page-break-inside:avoid;break-inside:avoid;background:${rIdx % 2 === 1 ? '#F8FAFC' : '#FFFFFF'};">${cols.map((c, idx) => {
          const h = headers[idx] || {};
          const color = h.tone === 'green' ? '#15803D' : (h.tone === 'red' ? '#B91C1C' : '#0F172A');
          const fw = h.bold || h.tone ? '700' : '400';
          return `<td style="padding:4px 4px;border-bottom:1px solid #E2E8F0;font-size:${fz}px;font-weight:${fw};text-align:${h.align || 'left'};color:${color};${(h.nowrap || h.align === 'right') ? 'white-space:nowrap;' : ''}">${escapeHtml(c)}</td>`;
        }).join('')}</tr>`).join('')
      : `<tr style="page-break-inside:avoid;break-inside:avoid;"><td colspan="${headers.length}" style="padding:8px;text-align:center;color:#475569;font-size:${fz}px;background:#F8FAFC;font-style:italic;">${escapeHtml(emptyMsg || 'No records matched the selected PG and date filter.')}</td></tr>`;
    const tfoot = footerRow
      ? `<tfoot><tr style="background:#EEF2FF;font-weight:800;page-break-inside:avoid;break-inside:avoid;">${footerRow.map((c, idx) => {
          const h = headers[idx] || {};
          return `<td style="padding:5px 4px;border-top:1.5px solid #4F46E5;font-size:${fz}px;text-align:${h.align || 'left'};color:#1E1B4B;${(h.nowrap || h.align === 'right') ? 'white-space:nowrap;' : ''}">${escapeHtml(c)}</td>`;
        }).join('')}</tr></tfoot>`
      : '';
    return `
      <table class="pg-flow-table" style="width:100%;border-collapse:collapse;border:1px solid #CBD5E1;margin-bottom:4px;">
        <thead style="display:table-header-group;"><tr>${ths}</tr></thead>
        <tbody>${trs}</tbody>
        ${tfoot}
      </table>
    `;
  }

  function renderPgComparisonChartHtml(pgRows) {
    if (!Array.isArray(pgRows) || pgRows.length === 0) return '';
    const maxVal = Math.max(1, ...pgRows.map(p => Math.max(Number(p.monthlyRentBilled) || 0, Number(p.monthlyRentCollected) || 0, Number(p.outstandingAmount) || 0)));
    const rowsHtml = pgRows.map(p => {
      const billed = Number(p.monthlyRentBilled) || 0;
      const coll = Number(p.monthlyRentCollected) || 0;
      const out = Number(p.outstandingAmount) || 0;
      const wB = billed > 0 ? Math.max(3, Math.round((billed / maxVal) * 100)) : 0;
      const wC = coll > 0 ? Math.max(3, Math.round((coll / maxVal) * 100)) : 0;
      const wO = out > 0 ? Math.max(3, Math.round((out / maxVal) * 100)) : 0;
      return `
        <div class="pg-pdf-avoid" style="margin-bottom:6px;">
          <div style="display:flex;justify-content:space-between;font-size:10px;font-weight:700;color:#1E293B;margin-bottom:2px;">
            <span>${escapeHtml(p.pgName)}</span>
            <span style="font-weight:500;color:#475569;">Billed ${formatInr(billed)} • Collected ${formatInr(coll)} • Due ${formatInr(out)}</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:2px;background:#FFFFFF;padding:4px 7px;border:1px solid #E2E8F0;border-radius:6px;">
            <div style="display:flex;align-items:center;gap:6px;"><span style="width:58px;font-size:8.5px;color:#4338CA;font-weight:700;">Billed</span><div style="flex:1;background:#EEF2FF;height:7px;border-radius:4px;overflow:hidden;"><div style="width:${wB}%;height:100%;background:#4F46E5;border-radius:4px;"></div></div></div>
            <div style="display:flex;align-items:center;gap:6px;"><span style="width:58px;font-size:8.5px;color:#15803D;font-weight:700;">Collected</span><div style="flex:1;background:#DCFCE7;height:7px;border-radius:4px;overflow:hidden;"><div style="width:${wC}%;height:100%;background:#10B981;border-radius:4px;"></div></div></div>
            <div style="display:flex;align-items:center;gap:6px;"><span style="width:58px;font-size:8.5px;color:#B91C1C;font-weight:700;">Outstanding</span><div style="flex:1;background:#FEE2E2;height:7px;border-radius:4px;overflow:hidden;"><div style="width:${wO}%;height:100%;background:#EF4444;border-radius:4px;"></div></div></div>
          </div>
        </div>
      `;
    }).join('');
    return `
      <div class="pg-flow-item pg-flow-card pg-pdf-avoid" style="background:#F8FAFC;border:1px solid #CBD5E1;border-radius:8px;padding:9px 11px;margin-bottom:12px;page-break-inside:avoid;break-inside:avoid;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <div style="font-size:11.5px;font-weight:800;color:#1E1B4B;">PG-Wise Rent Collection vs Outstanding Comparison</div>
          <div style="font-size:9px;color:#475569;">
            <span style="color:#4F46E5;font-weight:700;">■ Billed</span> &nbsp;
            <span style="color:#10B981;font-weight:700;">■ Collected</span> &nbsp;
            <span style="color:#EF4444;font-weight:700;">■ Outstanding</span>
          </div>
        </div>
        ${rowsHtml}
      </div>
    `;
  }

  function buildPgReportPdfHtml(reportType, snapshot, settings) {
    if (!snapshot) throw new Error('Snapshot required to build PG report PDF.');
    const type = REPORT_TITLES[reportType] ? reportType : 'monthly_financial';
    const title = REPORT_TITLES[type];
    const { pgLabel, periodLabel } = describeScopeLabel(snapshot);
    const ownerName = (settings && settings.businessName) || 'Rentora PG Management';
    const ownerMeta = [settings && settings.phone, settings && settings.address].filter(Boolean).join(' • ');
    const genDate = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const s = snapshot.summary;
    const isAllPg = Boolean(snapshot.filters && snapshot.filters.pgId === 'all' && (snapshot.occupancyAnalytics.pgWise || []).length > 1);
    const payDet = snapshot.paymentCollectionDetails || { rows: [], totalCollected: s.totalRentCollected, count: 0 };

    const blocksHtml = [];

    const pushTableSection = (opts) => {
      blocksHtml.push(`
        <div class="pg-flow-item pg-flow-table-sec" style="margin-bottom:8px;">
          <div class="pg-sec-title" style="font-weight:800;font-size:12px;color:#1E1B4B;margin:0 0 4px;padding-bottom:2px;border-bottom:1.5px solid #E2E8F0;page-break-after:avoid;break-after:avoid;">${escapeHtml(opts.heading)}</div>
          ${renderPdfTable(opts.headers, opts.rows, opts.footerRow, opts.emptyMsg, opts.fontSizePx || 8.8)}
          ${opts.noteHtml || ''}
        </div>
      `);
    };

    const addMonthlySummarySection = () => {
      const m = snapshot.monthlyCollection;
      pushTableSection({
        heading: 'Month-Wise Rent Billed vs Collected',
        headers: [
          { label: 'Month' }, { label: 'Bills', align: 'right', nowrap: true },
          { label: 'Rent Billed', align: 'right', nowrap: true },
          { label: 'Collected', align: 'right', tone: 'green', nowrap: true },
          { label: 'Outstanding', align: 'right', tone: 'red', nowrap: true },
          { label: 'Paid/Part/Unpaid', align: 'right', nowrap: true }
        ],
        rows: m.months.map(x => [x.label, x.billCount, formatInr(x.billedAmount), formatInr(x.collectedAmount), formatInr(x.outstandingAmount), `${x.paidCount} / ${x.partialCount} / ${x.unpaidCount}`]),
        footerRow: ['TOTAL', m.totals.billCount, formatInr(m.totals.billedAmount), formatInr(m.totals.collectedAmount), formatInr(m.totals.outstandingAmount), `${m.totals.paidCount} / ${m.totals.partialCount} / ${m.totals.unpaidCount}`],
        emptyMsg: 'No monthly bills were generated for this selected period.',
        fontSizePx: 9.8
      });
    };

    const addPgWiseSection = () => {
      const pgRows = snapshot.occupancyAnalytics.pgWise || [];
      pushTableSection({
        heading: `PG-Wise Property Breakdown (${pgRows.length} PG Properties)`,
        headers: [
          { label: 'PG Name' }, { label: 'Tenants', align: 'right', nowrap: true },
          { label: 'Rms/Beds', align: 'right', nowrap: true }, { label: 'Occ / Vac', align: 'right', nowrap: true },
          { label: 'Occ %', align: 'right', nowrap: true }, { label: 'Rent Billed', align: 'right', nowrap: true },
          { label: 'Collected', align: 'right', tone: 'green', nowrap: true },
          { label: 'Outstanding', align: 'right', tone: 'red', nowrap: true },
          { label: 'Advance Held', align: 'right', nowrap: true }, { label: 'Deposit Held', align: 'right', nowrap: true }
        ],
        rows: pgRows.map(p => [
          p.pgName, p.activeTenants, `${p.totalRooms}R / ${p.totalBeds}B`, `${p.occupiedBeds} / ${p.vacantBeds}`,
          `${p.occupancyPercent}%`, formatInr(p.monthlyRentBilled), formatInr(p.monthlyRentCollected),
          formatInr(p.outstandingAmount), formatInr(p.advanceRentHeld), formatInr(p.securityDepositsHeld)
        ]),
        footerRow: [
          'TOTAL', s.activeTenants, `${s.totalRooms}R / ${s.totalBeds}B`, `${s.occupiedBeds} / ${s.vacantBeds}`,
          `${s.occupancyPercent}%`, formatInr(s.totalRentBilled), formatInr(s.totalRentCollected),
          formatInr(s.totalOutstanding), formatInr(s.advanceRentHeld), formatInr(s.securityDepositsHeld)
        ],
        emptyMsg: 'No PG properties matched the selected scope.',
        fontSizePx: 8.1
      });
      if (pgRows.length > 0) {
        blocksHtml.push(renderPgComparisonChartHtml(pgRows));
      }
    };

    const addPaymentCollectionSection = () => {
      pushTableSection({
        heading: `Payment Collection Details (${payDet.rows.length} Record(s))`,
        headers: [
          { label: 'Tenant Name' }, { label: 'PG Name' }, { label: 'Room / Bed', nowrap: true },
          { label: 'Payment Date', nowrap: true }, { label: 'Amount', align: 'right', tone: 'green', nowrap: true },
          { label: 'Method', nowrap: true }, { label: 'UTR / Reference' }, { label: 'Bill Month', nowrap: true }
        ],
        rows: payDet.rows.map(r => [
          r.tenantName, r.pgName, `${r.roomNumber} • ${r.bedNumber}`, r.paymentDate,
          formatInr(r.amountReceived), r.paymentMethod, r.transactionReference, r.relatedBillMonth
        ]),
        footerRow: ['TOTAL COLLECTED', `${payDet.rows.length} Payment(s)`, '', '', formatInr(payDet.totalCollected), '', '', ''],
        emptyMsg: 'No monthly rent payment records were found for this selected PG and reporting period.',
        fontSizePx: 9.2
      });
    };

    const addOutstandingSection = () => {
      const out = snapshot.outstandingReport;
      pushTableSection({
        heading: `Outstanding Rent Details (${out.tenantsCount} Tenant(s))`,
        headers: [
          { label: 'Tenant Name' }, { label: 'PG Name' }, { label: 'Room & Bed', nowrap: true },
          { label: 'Bill Month', nowrap: true }, { label: 'Due Date', nowrap: true },
          { label: 'Original', align: 'right', nowrap: true }, { label: 'Paid', align: 'right', tone: 'green', nowrap: true },
          { label: 'Outstanding', align: 'right', tone: 'red', nowrap: true },
          { label: 'Pending Days', align: 'right', nowrap: true }, { label: 'Last Payment', nowrap: true }
        ],
        rows: out.rows.map(r => [
          r.tenantName, r.pgName, `${r.roomNumber} • ${r.bedNumber}`, r.oldestPendingMonth,
          r.dueDate || '—', formatInr(r.originalBillAmount || 0), formatInr(r.totalPaid || 0),
          formatInr(r.outstandingAmount), `${Number(r.pendingDays || 0)} d`, r.lastPaymentDate
        ]),
        footerRow: [
          'TOTAL OUTSTANDING', `${out.tenantsCount} Tenant(s)`, '', '', '',
          formatInr(out.totalOriginalBillAmount || 0), formatInr(out.totalPaidAmount || 0),
          formatInr(out.totalOutstanding), '', ''
        ],
        emptyMsg: 'No pending outstanding monthly rent balances were found for this selected PG and period.',
        fontSizePx: 8.1
      });
    };

    const addAdvanceRentSection = () => {
      const adv = snapshot.advanceRentReport;
      pushTableSection({
        heading: `Advance Rent Details — Separate Ledger (${adv.rows.length} Tenant(s))`,
        headers: [
          { label: 'Tenant Name' }, { label: 'PG • Room & Bed' },
          { label: 'Advance Received', align: 'right', tone: 'green', nowrap: true },
          { label: 'Advance Utilized', align: 'right', nowrap: true },
          { label: 'Remaining Balance', align: 'right', nowrap: true },
          { label: 'Payment Date', nowrap: true }, { label: 'Payment Method', nowrap: true },
          { label: 'Reference / Status' }
        ],
        rows: adv.rows.map(r => [
          r.tenantName, `${r.pgName} • Rm ${r.roomNumber} ${r.bedNumber}`,
          formatInr(r.advancePaid), formatInr(r.advanceUtilizedNumeric || 0),
          formatInr(r.remainingAdvanceBalance ?? r.advancePaid),
          r.transactionDate || r.lastPaymentDate, r.paymentMethod,
          `${r.advanceStatus.toUpperCase()}${r.transactionReference && r.transactionReference !== '—' ? ` (${r.transactionReference})` : ''}`
        ]),
        footerRow: [
          'TOTAL ADVANCE', `${adv.rows.length} Tenant(s)`, formatInr(adv.totalAdvanceHeld),
          formatInr(adv.totalAdvanceUtilized || 0), formatInr(adv.totalRemainingAdvanceBalance ?? adv.totalAdvanceHeld),
          '', '', 'Separate Ledger'
        ],
        emptyMsg: 'No advance rent records were found for this selected PG and reporting period.',
        noteHtml: `<div class="pg-sec-note" style="padding:5px 8px;background:#EFF6FF;border:1px solid #BFDBFE;border-radius:5px;font-size:8.6px;color:#1E3A8A;margin-top:3px;"><strong>Policy Note:</strong> Advance Rent is held separately from monthly rental collections and is excluded from monthly rent income totals.</div>`,
        fontSizePx: 8.5
      });
    };

    const addSecurityDepositSection = () => {
      const dep = snapshot.securityDepositReport;
      pushTableSection({
        heading: `Security Deposit Details — Escrow Ledger (${dep.rows.length} Tenant(s))`,
        headers: [
          { label: 'Tenant Name' }, { label: 'PG • Room & Bed' },
          { label: 'Deposit Collected', align: 'right', tone: 'green', nowrap: true },
          { label: 'Amount Refunded', align: 'right', nowrap: true },
          { label: 'Remaining Liability', align: 'right', nowrap: true },
          { label: 'Collection Date', nowrap: true }, { label: 'Refund Date', nowrap: true }
        ],
        rows: dep.rows.map(r => [
          r.tenantName, `${r.pgName} • Rm ${r.roomNumber} ${r.bedNumber}`,
          formatInr(r.amountReceived), formatInr(r.amountRefunded), formatInr(r.remainingDepositBalance),
          r.collectionDate || r.lastPaymentDate, r.refundDate || 'Not Refunded'
        ]),
        footerRow: [
          'TOTAL ESCROW', `${dep.rows.length} Tenant(s)`, formatInr(dep.totalDepositsReceived),
          formatInr(dep.totalDepositsRefunded), formatInr(dep.totalDepositsHeld), '', 'Escrow Only'
        ],
        emptyMsg: 'No security deposit records were found for this selected PG and reporting period.',
        noteHtml: `<div class="pg-sec-note" style="padding:5px 8px;background:#F5F3FF;border:1px solid #DDD6FE;border-radius:5px;font-size:8.6px;color:#4C1D95;margin-top:3px;"><strong>Strict Escrow Notice:</strong> Security Deposits are refundable liabilities held in escrow and must NEVER be counted as monthly rental income.</div>`,
        fontSizePx: 8.7
      });
    };

    if (type === 'monthly_financial') {
      addMonthlySummarySection();
      if (isAllPg) addPgWiseSection();
      addPaymentCollectionSection();
      addOutstandingSection();
      addAdvanceRentSection();
      addSecurityDepositSection();
    } else if (type === 'tenant_wise') {
      const ta = snapshot.tenantAnalytics;
      pushTableSection({
        heading: `Tenant-Wise Analytics (${ta.rows.length} Tenant(s))`,
        headers: [
          { label: 'Tenant' }, { label: 'PG • Room • Bed' }, { label: 'Sharing • Food' },
          { label: 'Monthly Rent', align: 'right', nowrap: true }, { label: 'Billed', align: 'right', nowrap: true },
          { label: 'Paid', align: 'right', tone: 'green', nowrap: true }, { label: 'Outstanding', align: 'right', tone: 'red', nowrap: true }
        ],
        rows: ta.rows.map(r => [`${r.tenantName} (${r.contact})`, `${r.pgName} • Rm ${r.roomNumber} ${r.bedNumber}`, `${r.sharingType} • ${r.foodPreference}`, formatInr(r.applicableMonthlyRent), formatInr(r.totalMonthlyRentBilled), formatInr(r.totalRentPaid), formatInr(r.outstandingBalance)]),
        footerRow: ['TOTAL', `${ta.rows.length} Tenant(s)`, '', formatInr(ta.totals.applicableMonthlyRent), formatInr(ta.totals.totalMonthlyRentBilled), formatInr(ta.totals.totalRentPaid), formatInr(ta.totals.outstandingBalance)],
        emptyMsg: 'No tenant records matched the selected PG and filter criteria.',
        fontSizePx: 9.2
      });
    } else if (type === 'pg_wise') {
      addPgWiseSection();
    } else if (type === 'occupancy') {
      const occ = snapshot.occupancyAnalytics;
      pushTableSection({
        heading: 'Sharing-Type Occupancy Summary',
        headers: [{ label: 'Sharing Type' }, { label: 'Rooms', align: 'right' }, { label: 'Total Beds', align: 'right' }, { label: 'Occupied', align: 'right', tone: 'green' }, { label: 'Vacant', align: 'right' }, { label: 'Occupancy %', align: 'right' }],
        rows: occ.sharingWise.map(x => [x.sharingType, x.roomsCount, x.totalBeds, x.occupiedBeds, x.vacantBeds, `${x.occupancyPercent}%`]),
        footerRow: ['TOTAL', occ.summary.totalRooms, occ.summary.totalBeds, occ.summary.occupiedBeds, occ.summary.vacantBeds, `${occ.summary.occupancyPercent}%`],
        emptyMsg: 'No rooms configured for selected PG.',
        fontSizePx: 9.5
      });
      pushTableSection({
        heading: `Room-Wise Occupancy Breakdown (${occ.roomWise.length} Room(s))`,
        headers: [{ label: 'PG Property' }, { label: 'Room' }, { label: 'Floor' }, { label: 'Sharing' }, { label: 'Occupied / Total', align: 'right' }, { label: 'Vacant', align: 'right' }, { label: 'Occ %', align: 'right' }],
        rows: occ.roomWise.map(r => [r.pgName, r.roomNumber, r.floor, r.sharingType, `${r.occupiedBeds} / ${r.totalBeds}`, r.vacantBeds, `${r.occupancyPercent}%`]),
        footerRow: ['TOTAL ROOMS', `${occ.roomWise.length} Room(s)`, '', '', `${occ.summary.occupiedBeds} / ${occ.summary.totalBeds}`, occ.summary.vacantBeds, `${occ.summary.occupancyPercent}%`],
        emptyMsg: 'No rooms found for selected PG.',
        fontSizePx: 9.2
      });
    } else if (type === 'outstanding') {
      addOutstandingSection();
      addPaymentCollectionSection();
    } else if (type === 'advance_rent') {
      addAdvanceRentSection();
    } else if (type === 'security_deposit') {
      addSecurityDepositSection();
    }

    return `
      <div class="pg-pdf-root" data-owner="${escapeHtml(ownerName)}" data-scope="${escapeHtml(pgLabel)}" data-period="${escapeHtml(periodLabel)}" data-gen="${escapeHtml(genDate)}" data-title="${escapeHtml(title)}" style="font-family:'Inter','Noto Sans Devanagari',Arial,sans-serif;color:#0F172A;background:#FFFFFF;width:720px;margin:0;padding:6px 10px;box-sizing:border-box;">
        <style>
          .pg-pdf-root * { box-sizing: border-box; }
          .pg-pdf-root thead { display: table-header-group; }
          .pg-pdf-root tr, .pg-pdf-root .pg-pdf-avoid { page-break-inside: avoid; break-inside: avoid; }
          .pg-pdf-root .pg-sec-title { page-break-after: avoid; break-after: avoid; }
        </style>
        <div class="pg-flow-item pg-flow-card pg-pdf-avoid">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #4F46E5;padding-bottom:7px;margin-bottom:9px;">
            <div>
              <div style="display:inline-block;background:#4F46E5;color:#FFFFFF;font-size:9.5px;font-weight:800;padding:2px 8px;border-radius:999px;letter-spacing:0.5px;margin-bottom:4px;">RENTORA PG MANAGEMENT</div>
              <div style="font-size:17px;font-weight:800;color:#1E1B4B;">${escapeHtml(title)}</div>
              <div style="font-size:10.5px;color:#475569;margin-top:2px;"><strong>${escapeHtml(ownerName)}</strong>${ownerMeta ? ` • ${escapeHtml(ownerMeta)}` : ''}</div>
            </div>
            <div style="text-align:right;max-width:250px;">
              <div style="font-size:10.5px;font-weight:700;color:#4338CA;">${escapeHtml(pgLabel)}</div>
              <div style="font-size:10.5px;color:#334155;margin-top:2px;">${escapeHtml(periodLabel)}</div>
              <div style="font-size:9.5px;color:#64748B;margin-top:2px;">Generated: ${escapeHtml(genDate)}</div>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin-bottom:7px;">
            <div style="background:#EEF2FF;padding:7px 9px;border-radius:7px;border:1px solid #C7D2FE;">
              <div style="font-size:8.5px;color:#4338CA;font-weight:700;text-transform:uppercase;">Rent Billed</div>
              <div style="font-size:13.5px;font-weight:800;color:#1E1B4B;margin-top:2px;">${formatInr(s.totalRentBilled)}</div>
            </div>
            <div style="background:#DCFCE7;padding:7px 9px;border-radius:7px;border:1px solid #BBF7D0;">
              <div style="font-size:8.5px;color:#15803D;font-weight:700;text-transform:uppercase;">Rent Collected</div>
              <div style="font-size:13.5px;font-weight:800;color:#14532D;margin-top:2px;">${formatInr(s.totalRentCollected)}</div>
            </div>
            <div style="background:#FEF2F2;padding:7px 9px;border-radius:7px;border:1px solid #FECACA;">
              <div style="font-size:8.5px;color:#B91C1C;font-weight:700;text-transform:uppercase;">Outstanding</div>
              <div style="font-size:13.5px;font-weight:800;color:#7F1D1D;margin-top:2px;">${formatInr(s.totalOutstanding)}</div>
            </div>
            <div style="background:#F8FAFC;padding:7px 9px;border-radius:7px;border:1px solid #CBD5E1;">
              <div style="font-size:8.5px;color:#475569;font-weight:700;text-transform:uppercase;">Occupancy</div>
              <div style="font-size:13.5px;font-weight:800;color:#0F172A;margin-top:2px;">${s.occupiedBeds}/${s.totalBeds} (${s.occupancyPercent}%)</div>
            </div>
          </div>

          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;padding:6px 9px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:6px;font-size:9.5px;color:#475569;margin-bottom:9px;">
            <span><strong>Advance Rent Held (Separate):</strong> ${formatInr(s.advanceRentHeld)}</span>
            <span><strong>Security Deposits Held (Escrow — Not Rent Income):</strong> ${formatInr(s.securityDepositsHeld)}</span>
            <span><strong>Active Tenants:</strong> ${s.activeTenants}</span>
          </div>
        </div>

        ${blocksHtml.join('\n')}
      </div>
    `;
  }

  /**
   * Automatically reflows continuous DOM sections into fitted A4 page slices ONLY
   * when remaining vertical space is exhausted — eliminating empty gaps while
   * keeping section headings attached to their first row and repeating <thead>
   * whenever long tables overflow onto additional pages.
   */
  function paginateFlowDomForPdf(rootEl, maxPagePx) {
    if (!rootEl || typeof document === 'undefined') return rootEl;
    const budget = maxPagePx || 995;
    const items = Array.from(rootEl.querySelectorAll(':scope > .pg-flow-item'));
    if (items.length === 0) return rootEl;

    const styleNode = rootEl.querySelector('style');
    const pages = [];
    let curPage = document.createElement('div');
    curPage.className = 'pg-flow-page';
    curPage.style.cssText = 'width:720px;padding:4px 10px;background:#FFFFFF;box-sizing:border-box;';
    let usedPx = 0;

    const startNewPage = () => {
      if (curPage.children.length > 0) {
        curPage.style.pageBreakAfter = 'always';
        curPage.style.breakAfter = 'page';
        pages.push(curPage);
      }
      curPage = document.createElement('div');
      curPage.className = 'pg-flow-page';
      curPage.style.cssText = 'width:720px;padding:4px 10px;background:#FFFFFF;box-sizing:border-box;';
      usedPx = 0;
    };

    const measureH = (el) => {
      const rect = el.getBoundingClientRect();
      const cs = window.getComputedStyle ? window.getComputedStyle(el) : null;
      const mt = cs ? (parseFloat(cs.marginTop) || 0) : 0;
      const mb = cs ? (parseFloat(cs.marginBottom) || 0) : 8;
      return Math.ceil((rect.height || 0) + mt + mb);
    };

    items.forEach(item => {
      const rem = budget - usedPx;
      const fullH = measureH(item);

      if (!item.classList.contains('pg-flow-table-sec')) {
        if (fullH > rem && curPage.children.length > 0) {
          startNewPage();
        }
        curPage.appendChild(item);
        usedPx += fullH;
        return;
      }

      // If whole heading + table + optional attached note fits cleanly, keep continuous flow!
      if (fullH <= rem) {
        curPage.appendChild(item);
        usedPx += fullH;
        return;
      }

      const headingEl = item.querySelector('.pg-sec-title');
      const tableEl = item.querySelector('table');
      const noteEl = item.querySelector('.pg-sec-note');
      const theadEl = tableEl ? tableEl.querySelector('thead') : null;
      const tfootEl = tableEl ? tableEl.querySelector('tfoot') : null;
      const rows = tableEl ? Array.from(tableEl.querySelectorAll('tbody > tr')) : [];

      const headH = headingEl ? measureH(headingEl) : 0;
      const noteH = noteEl ? measureH(noteEl) : 0;
      const theadH = theadEl ? Math.ceil(theadEl.getBoundingClientRect().height || 0) : 0;
      const tfootH = tfootEl ? Math.ceil(tfootEl.getBoundingClientRect().height || 0) : 0;
      const rowHeights = rows.map(r => Math.ceil(r.getBoundingClientRect().height || 20));

      // Require at least heading + thead + first row (+ footer & note if single-row table)
      const minStartH = headH + theadH + (rowHeights[0] || 22) + (rows.length <= 1 ? (tfootH + noteH) : 0) + 10;
      if (minStartH > rem && curPage.children.length > 0) {
        startNewPage();
      }

      // Split rows naturally across pages, repeating <thead> cleanly on overflow pages
      let rIdx = 0;
      let isFirstChunk = true;
      while (rIdx < rows.length || isFirstChunk) {
        const avail = budget - usedPx;
        const chromeH = (headingEl ? headH : 0) + theadH + 10;
        let fitCount = 0;
        let acc = chromeH;

        while (rIdx + fitCount < rows.length) {
          const nextRowH = rowHeights[rIdx + fitCount];
          const isLastAfterThis = (rIdx + fitCount + 1) === rows.length;
          const needTail = isLastAfterThis ? (tfootH + noteH) : 0;
          if (acc + nextRowH + needTail <= avail) {
            acc += nextRowH;
            fitCount += 1;
          } else {
            break;
          }
        }

        // Prevent empty header chunk or orphaned tfoot/note without any data row
        if (fitCount === 0 && curPage.children.length > 0) {
          startNewPage();
          continue;
        }
        if (fitCount === 0 && rows.length > 0) {
          fitCount = 1;
          acc += rowHeights[rIdx];
        }

        const chunkWrap = document.createElement('div');
        chunkWrap.className = 'pg-flow-item pg-flow-table-sec';
        chunkWrap.style.marginBottom = '8px';
        if (headingEl) {
          const hClone = headingEl.cloneNode(true);
          if (!isFirstChunk) hClone.textContent = `${headingEl.textContent} (Continued)`;
          chunkWrap.appendChild(hClone);
        }
        const tblClone = document.createElement('table');
        tblClone.className = tableEl.className;
        tblClone.style.cssText = tableEl.style.cssText;
        if (theadEl) tblClone.appendChild(theadEl.cloneNode(true));
        const tbClone = document.createElement('tbody');
        for (let k = 0; k < fitCount; k++) {
          tbClone.appendChild(rows[rIdx + k]);
        }
        tblClone.appendChild(tbClone);

        const isFinalChunk = (rIdx + fitCount) >= rows.length;
        if (isFinalChunk && tfootEl) {
          tblClone.appendChild(tfootEl.cloneNode(true));
          acc += tfootH;
        }
        chunkWrap.appendChild(tblClone);
        if (isFinalChunk && noteEl) {
          chunkWrap.appendChild(noteEl.cloneNode(true));
          acc += noteH;
        }
        curPage.appendChild(chunkWrap);
        usedPx += acc;
        rIdx += fitCount;
        isFirstChunk = false;

        if (!isFinalChunk) {
          startNewPage();
        }
      }
    });

    if (curPage.children.length > 0) {
      pages.push(curPage);
    }

    rootEl.innerHTML = '';
    rootEl.style.padding = '0';
    if (styleNode) rootEl.appendChild(styleNode);
    pages.forEach(p => rootEl.appendChild(p));
    return rootEl;
  }

  async function downloadPgReportPdf(reportType, snapshot, settings) {
    const html = buildPgReportPdfHtml(reportType, snapshot, settings);
    const { pgLabel, periodLabel } = describeScopeLabel(snapshot);
    const safePg = pgLabel.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_');
    const safePeriod = periodLabel.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_');
    const filename = `Rentora_PG_${reportType}_${safePg}_${safePeriod}.pdf`;

    if (typeof window !== 'undefined' && typeof window.html2pdf !== 'undefined') {
      const container = document.createElement('div');
      container.innerHTML = html;
      container.style.position = 'fixed';
      container.style.top = '0';
      container.style.left = '0';
      container.style.width = '720px';
      container.style.margin = '0';
      container.style.padding = '0';
      container.style.zIndex = '-99999';
      container.style.background = '#FFFFFF';
      container.style.pointerEvents = 'none';
      document.body.appendChild(container);
      try {
        if (document.fonts && document.fonts.ready) {
          try { await document.fonts.ready; } catch (_) {}
        }
        await new Promise(r => setTimeout(r, 140));
        const rootEl = container.firstElementChild;
        const ownerName = rootEl.getAttribute('data-owner') || 'Rentora PG Management';
        const genDate = rootEl.getAttribute('data-gen') || '';
        const scopeLabel = rootEl.getAttribute('data-scope') || pgLabel;
        const perLabel = rootEl.getAttribute('data-period') || periodLabel;

        paginateFlowDomForPdf(rootEl, 995);

        const worker = window.html2pdf().set({
          margin: [7, 7, 12, 7],
          filename,
          image: { type: 'jpeg', quality: 0.96 },
          html2canvas: { scale: 2, scrollX: 0, scrollY: 0, useCORS: true, logging: false },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          pagebreak: { mode: ['css'], avoid: ['tr', '.pg-pdf-avoid'] }
        }).from(rootEl).toPdf();

          const pdf = await worker.get('pdf');
          const pageCount = pdf.internal.getNumberOfPages();
          const pageWidth = pdf.internal.pageSize.getWidth();
          const pageHeight = pdf.internal.pageSize.getHeight();
          for (let i = 1; i <= pageCount; i++) {
            pdf.setPage(i);
            pdf.setDrawColor(203, 213, 225);
            pdf.setLineWidth(0.3);
            pdf.line(7, pageHeight - 9.5, pageWidth - 7, pageHeight - 9.5);
            pdf.setFont('helvetica', 'normal');
            pdf.setFontSize(7.6);
            pdf.setTextColor(100, 116, 139);
            const leftFooter = `Rentora PG • ${ownerName} • ${scopeLabel} (${perLabel})`;
            pdf.text(leftFooter.length > 78 ? `${leftFooter.slice(0, 75)}...` : leftFooter, 7, pageHeight - 5.2);
            pdf.setFont('helvetica', 'bold');
            pdf.setTextColor(51, 65, 85);
            pdf.text(`Generated ${genDate}  •  Page ${i} of ${pageCount}`, pageWidth - 7, pageHeight - 5.2, { align: 'right' });
          }
        pdf.save(filename);
        if (typeof window.showRentoraToast === 'function') {
          window.showRentoraToast(`Downloaded ${filename}`, 'success');
        }
      } finally {
        container.remove();
      }
    } else if (typeof window !== 'undefined') {
      const win = window.open('', '_blank');
      if (win) {
        win.document.write(`<!DOCTYPE html><html><head><title>${escapeHtml(REPORT_TITLES[reportType] || 'PG Report')}</title></head><body>${html}</body></html>`);
        win.document.close();
        win.print();
      }
    }
    return filename;
  }

  const api = {
    REPORT_TITLES,
    buildPgExcelSheets,
    buildPgPremiumWorkbookSpec,
    buildPgReportWorkbook,
    downloadPgExcelReport,
    buildPgReportPdfHtml,
    downloadPgReportPdf
  };

  if (typeof window !== 'undefined') {
    window.RentoraPGExport = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
