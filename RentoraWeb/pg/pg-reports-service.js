/**
 * RENTORA PG MANAGEMENT MODULE - REPORTS, FINANCIAL ANALYTICS & BUSINESS INSIGHTS (PHASE 5)
 * Uses Phase 1-4 PG state & billing/payment ledger as source of truth.
 * Completely isolated from Property Management & Tenant APK.
 */

(function () {
  'use strict';

  function getService() {
    return typeof window !== 'undefined' ? window.RentoraPGService : null;
  }

  function getCurrentOwnerContext(state, options) {
    const opts = options || {};
    if (opts.ownerId) {
      return { ownerId: String(opts.ownerId), isDemo: Boolean(opts.isDemo) };
    }
    const winState = (typeof window !== 'undefined' && window.__rentoraState) ? window.__rentoraState : null;
    const isDemo = Boolean((state && state.demoMode) || (winState && winState.isDemoMode));
    if (isDemo) {
      return { ownerId: 'demo-user-1', isDemo: true };
    }
    if (winState && winState.currentUser && winState.currentUser.uid) {
      return { ownerId: String(winState.currentUser.uid), isDemo: false };
    }
    try {
      if (typeof firebase !== 'undefined' && firebase.auth && firebase.auth().currentUser) {
        return { ownerId: firebase.auth().currentUser.uid, isDemo: false };
      }
    } catch (_) {}
    if (opts.fallbackOwnerId) {
      return { ownerId: String(opts.fallbackOwnerId), isDemo: false };
    }
    return { ownerId: null, isDemo: false };
  }

  function isRecordAccessibleForOwner(record, ctx) {
    if (!record) return false;
    const isDemoRecord = Boolean(
      record.isDemo === true ||
      record.ownerId === 'demo-user-1' ||
      String(record.id || '').startsWith('pg-demo-') ||
      String(record.pgId || '').startsWith('pg-demo-')
    );
    if (!ctx.isDemo && isDemoRecord) {
      return false;
    }
    if (ctx.ownerId && record.ownerId && record.ownerId !== ctx.ownerId) {
      return false;
    }
    return true;
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function getMonthEndDate(ym) {
    const parts = String(ym || '').split('-');
    const y = Number(parts[0]);
    const m = Number(parts[1]);
    if (!y || !m) return `${ym}-31`;
    const lastDay = new Date(y, m, 0).getDate();
    return `${y}-${pad2(m)}-${pad2(lastDay)}`;
  }

  function formatMonthLabel(ym) {
    if (!ym || !/^\d{4}-\d{2}$/.test(String(ym))) return String(ym || '—');
    const [y, m] = String(ym).split('-').map(Number);
    const dt = new Date(y, m - 1, 1);
    return dt.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  }

  function normalizeDateOnly(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    return s.slice(0, 10);
  }

  function calcPendingDays(dueDateStr) {
    const clean = normalizeDateOnly(dueDateStr);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return 0;
    const dueMs = Date.parse(`${clean}T00:00:00Z`);
    if (!Number.isFinite(dueMs)) return 0;
    const now = new Date();
    const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    return Math.max(0, Math.floor((todayUtc - dueMs) / 86400000));
  }

  function normalizeReportFilters(rawFilters, state) {
    const f = rawFilters || {};
    const now = new Date();
    const defaultMonth = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
    const defaultYear = String(now.getFullYear());

    const pgId = f.pgId ? String(f.pgId) : 'all';
    const periodMode = ['monthly', 'yearly', 'custom', 'all'].includes(f.periodMode) ? f.periodMode : 'all';
    const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(String(f.month || '')) ? String(f.month) : defaultMonth;
    const year = /^\d{4}$/.test(String(f.year || '')) ? String(f.year) : defaultYear;

    let startDate = '';
    let endDate = '';

    if (periodMode === 'monthly') {
      startDate = `${month}-01`;
      endDate = getMonthEndDate(month);
    } else if (periodMode === 'yearly') {
      startDate = `${year}-01-01`;
      endDate = `${year}-12-31`;
    } else if (periodMode === 'custom') {
      startDate = normalizeDateOnly(f.startDate);
      endDate = normalizeDateOnly(f.endDate);
      if (startDate && endDate && startDate > endDate) {
        throw new Error('Custom Start Date cannot be after End Date.');
      }
    }

    return {
      pgId,
      periodMode,
      month,
      year,
      startDate,
      endDate,
      foodPreference: f.foodPreference || 'all',
      sharingType: f.sharingType || 'all',
      tenantStatus: f.tenantStatus || 'all',
      paymentStatus: f.paymentStatus || 'all',
      search: String(f.search || '').trim().toLowerCase()
    };
  }

  function matchesDateBounds(dateStr, filters, fallbackMonth) {
    if (!filters || filters.periodMode === 'all') return true;
    if (filters.periodMode === 'monthly') {
      if (fallbackMonth && /^\d{4}-\d{2}$/.test(fallbackMonth)) {
        return fallbackMonth === filters.month;
      }
      const d = normalizeDateOnly(dateStr);
      return Boolean(d && d >= filters.startDate && d <= filters.endDate);
    }
    if (filters.periodMode === 'yearly') {
      if (fallbackMonth && /^\d{4}-\d{2}$/.test(fallbackMonth)) {
        return fallbackMonth.startsWith(`${filters.year}-`);
      }
      const d = normalizeDateOnly(dateStr);
      return Boolean(d && d >= filters.startDate && d <= filters.endDate);
    }
    // custom range strictly checks actual date
    const d = normalizeDateOnly(dateStr || (fallbackMonth ? `${fallbackMonth}-01` : ''));
    if (!d) return false;
    if (filters.startDate && d < filters.startDate) return false;
    if (filters.endDate && d > filters.endDate) return false;
    return true;
  }

  function isPaymentInPeriod(payment, filters) {
    if (!filters || filters.periodMode === 'all') return true;
    const payDate = normalizeDateOnly(payment.paymentDate || (payment.createdAt ? String(payment.createdAt).slice(0, 10) : ''));
    if (payDate) {
      if (filters.startDate && payDate < filters.startDate) return false;
      if (filters.endDate && payDate > filters.endDate) return false;
      return true;
    }
    const bp = String(payment.billingPeriod || '');
    if (filters.periodMode === 'monthly') return bp === filters.month;
    if (filters.periodMode === 'yearly') return bp.startsWith(`${filters.year}-`);
    return false;
  }

  function isBillInPeriod(bill, filters) {
    if (!filters || filters.periodMode === 'all') return true;
    if (filters.periodMode === 'custom') {
      return matchesDateBounds(bill.billDate || (bill.billingMonth ? `${bill.billingMonth}-01` : ''), filters, null);
    }
    return matchesDateBounds(bill.billDate, filters, bill.billingMonth);
  }

  function normalizeSharingLabel(roomOrTenant, bedCountFallback) {
    if (roomOrTenant && roomOrTenant.sharingName && String(roomOrTenant.sharingName).toLowerCase() !== 'custom') {
      return String(roomOrTenant.sharingName);
    }
    if (roomOrTenant && roomOrTenant.sharingType && String(roomOrTenant.sharingType).toLowerCase() !== 'custom') {
      return String(roomOrTenant.sharingType);
    }
    const cnt = Number(roomOrTenant && (roomOrTenant.customSharingCount || roomOrTenant.totalBeds)) || Number(bedCountFallback) || 1;
    if (cnt === 1) return 'Single';
    if (cnt === 2) return 'Double';
    if (cnt === 3) return 'Triple';
    return `${cnt} Sharing`;
  }

  function decorateBillsMap(allBills) {
    const svc = getService();
    if (svc && typeof svc.decorateAllPgBills === 'function') {
      return svc.decorateAllPgBills(allBills);
    }
    // Standalone deterministic FIFO fallback (used in isolated unit tests without DOM)
    const byTenant = new Map();
    (allBills || []).forEach(b => {
      const k = b.pgTenantId || '__none__';
      if (!byTenant.has(k)) byTenant.set(k, []);
      byTenant.get(k).push(b);
    });
    const out = [];
    byTenant.forEach(list => {
      const sorted = list.slice().sort((a, b) => String(a.billingMonth || '').localeCompare(String(b.billingMonth || '')));
      let prevRem = 0;
      sorted.forEach((b, idx) => {
        const curRent = Math.max(0, Number(b.currentRent ?? b.applicableMonthlyRent ?? 0) || 0);
        const adjAmt = Math.max(0, Number(b.transferAdjustmentApplied || 0));
        const credAmt = Math.max(0, Number(b.advanceCreditApplied || 0));
        const grossCur = curRent + adjAmt;
        const credToCur = Math.min(grossCur, credAmt);
        const credToPrev = Math.max(0, credAmt - credToCur);
        const netCur = Math.max(0, grossCur - credToCur);
        const prevDue = Math.max(0, Number(b.previousDue || 0));
        const netPrevDue = Math.max(0, prevDue - credToPrev);
        const paid = Math.max(0, Number(b.paidAmount || 0));
        const totalPay = netCur + netPrevDue;
        const capPrev = idx === 0
          ? netPrevDue
          : Math.min(netPrevDue, Math.max(0, prevRem - credToPrev));
        const prevPaid = idx === 0
          ? Math.min(capPrev, paid)
          : Math.max(0, netPrevDue - capPrev);
        const curPaid = Math.min(netCur, Math.max(0, idx === 0 ? (paid - prevPaid) : paid));
        const curRem = Math.max(0, netCur - curPaid);
        const rem = capPrev - (idx === 0 ? prevPaid : 0) + curRem;
        prevRem = rem;
        const st = rem <= 0 && (totalPay > 0 || paid > 0 || credAmt > 0) ? 'paid' : (paid > 0 ? 'partial' : 'unpaid');
        out.push({
          ...b,
          currentRent: curRent,
          previousDue: prevDue,
          totalPayable: totalPay,
          currentBillPaid: curPaid,
          currentBillRemaining: curRem,
          remainingAmount: rem,
          paymentStatus: st
        });
      });
    });
    return out;
  }

  function computePgReportsSnapshot(rawFilters, stateOverride, options) {
    const svc = getService();
    const state = stateOverride || (svc ? svc.state : null) || {};
    const ctx = getCurrentOwnerContext(state, options);
    const filters = normalizeReportFilters(rawFilters, state);

    // Owner & Demo Isolation Filter
    const allAccessiblePgs = (state.pgProperties || []).filter(p => !p.isDeleted && isRecordAccessibleForOwner(p, ctx));
    const pgMap = new Map();
    allAccessiblePgs.forEach(p => pgMap.set(p.id, p));

    // If specific PG is requested, ensure it belongs to owner
    const scopedPgs = filters.pgId === 'all'
      ? allAccessiblePgs
      : (pgMap.has(filters.pgId) ? [pgMap.get(filters.pgId)] : []);
    const scopedPgIds = new Set(scopedPgs.map(p => p.id));

    const rooms = (state.pgRooms || []).filter(r => scopedPgIds.has(r.pgId) && isRecordAccessibleForOwner(r, ctx));
    const beds = (state.pgBeds || []).filter(b => scopedPgIds.has(b.pgId) && isRecordAccessibleForOwner(b, ctx));
    const tenants = (state.pgTenants || []).filter(t => scopedPgIds.has(t.pgId) && isRecordAccessibleForOwner(t, ctx));
    const billsRaw = (state.pgBills || []).filter(b => scopedPgIds.has(b.pgId) && b.status !== 'cancelled' && isRecordAccessibleForOwner(b, ctx));
    const paymentsRaw = (state.pgPayments || []).filter(p => scopedPgIds.has(p.pgId) && isRecordAccessibleForOwner(p, ctx));

    // Decorate all accessible bills chronologically ONCE to prevent previous-due double counting
    const decoratedAllBills = decorateBillsMap(billsRaw);
    const filteredBills = decoratedAllBills.filter(b => isBillInPeriod(b, filters));
    const filteredPayments = paymentsRaw.filter(p => isPaymentInPeriod(p, filters));

    // Build fast Map indexes for O(N) lookups (performance on large datasets)
    const roomMap = new Map();
    rooms.forEach(r => roomMap.set(r.id, r));

    const bedsByRoom = new Map();
    const bedsByPg = new Map();
    beds.forEach(b => {
      if (!bedsByRoom.has(b.roomId)) bedsByRoom.set(b.roomId, []);
      bedsByRoom.get(b.roomId).push(b);
      if (!bedsByPg.has(b.pgId)) bedsByPg.set(b.pgId, []);
      bedsByPg.get(b.pgId).push(b);
    });

    const activeTenants = tenants.filter(t => t.status === 'active' || !t.status);
    const tenantMap = new Map();
    tenants.forEach(t => tenantMap.set(t.id, t));

    const activeTenantsByRoom = new Map();
    const activeTenantsByPg = new Map();
    activeTenants.forEach(t => {
      if (!activeTenantsByRoom.has(t.roomId)) activeTenantsByRoom.set(t.roomId, []);
      activeTenantsByRoom.get(t.roomId).push(t);
      if (!activeTenantsByPg.has(t.pgId)) activeTenantsByPg.set(t.pgId, []);
      activeTenantsByPg.get(t.pgId).push(t);
    });

    const billsByTenantAll = new Map();
    decoratedAllBills.forEach(b => {
      if (!billsByTenantAll.has(b.pgTenantId)) billsByTenantAll.set(b.pgTenantId, []);
      billsByTenantAll.get(b.pgTenantId).push(b);
    });

    const billsByTenantFiltered = new Map();
    filteredBills.forEach(b => {
      if (!billsByTenantFiltered.has(b.pgTenantId)) billsByTenantFiltered.set(b.pgTenantId, []);
      billsByTenantFiltered.get(b.pgTenantId).push(b);
    });

    const paymentsByTenantFiltered = new Map();
    const paymentsByTenantAll = new Map();
    paymentsRaw.forEach(p => {
      if (!paymentsByTenantAll.has(p.pgTenantId)) paymentsByTenantAll.set(p.pgTenantId, []);
      paymentsByTenantAll.get(p.pgTenantId).push(p);
    });
    filteredPayments.forEach(p => {
      if (!paymentsByTenantFiltered.has(p.pgTenantId)) paymentsByTenantFiltered.set(p.pgTenantId, []);
      paymentsByTenantFiltered.get(p.pgTenantId).push(p);
    });

    // Deduplicate monthly_rent payment tracking cleanly by ID
    const seenMonthlyPayIds = new Set();
    const monthlyRentPaymentsFiltered = [];
    const prorationRentRefundsFiltered = [];
    const advancePaymentsFiltered = [];
    const depositPaymentsFiltered = [];
    const depositRefundPaymentsFiltered = [];

    filteredPayments.forEach(p => {
      const cat = String(p.paymentCategory || '');
      if (cat === 'monthly_rent') {
        if (seenMonthlyPayIds.has(p.id)) return;
        seenMonthlyPayIds.add(p.id);
        monthlyRentPaymentsFiltered.push(p);
      } else if (cat === 'transfer_prorated_rent_refund') {
        prorationRentRefundsFiltered.push(p);
      } else if (cat === 'advance_rent' || cat === 'transfer_advance_collection') {
        advancePaymentsFiltered.push(p);
      } else if (cat === 'security_deposit') {
        depositPaymentsFiltered.push(p);
      } else if (cat === 'security_deposit_refund') {
        depositRefundPaymentsFiltered.push(p);
      }
    });

    // 1. Occupancy Metrics (Truth = pg_beds reconciled safely)
    const totalRooms = rooms.length;
    let totalBeds = beds.length;
    let occupiedBeds = beds.filter(b => b.status === 'occupied').length;
    let inactiveBeds = beds.filter(b => b.status === 'inactive').length;
    let vacantBeds = beds.filter(b => b.status === 'vacant' || !b.status).length;
    if (totalBeds === 0 && rooms.length > 0) {
      totalBeds = rooms.reduce((s, r) => s + (Number(r.totalBeds) || 0), 0);
      occupiedBeds = Math.min(totalBeds, activeTenants.length);
      vacantBeds = Math.max(0, totalBeds - occupiedBeds);
    }
    const occupancyPercent = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

    // 2. Summary Financials (Strict Phase 4 Ledger Rules)
    const totalRentBilled = filteredBills.reduce((s, b) => s + (Number(b.currentRent) || 0), 0);
    const totalRentRefundedFromTransfer = prorationRentRefundsFiltered.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const totalRentCollected = Math.max(0, monthlyRentPaymentsFiltered.reduce((s, p) => s + (Number(p.amount) || 0), 0) - totalRentRefundedFromTransfer);
    const totalOutstanding = filteredBills.reduce((s, b) => s + (Number(b.currentBillRemaining) || 0), 0);

    // 3A. Monthly Rent Collection Report & Trend
    const monthBucketMap = new Map();
    const ensureMonthBucket = (ym) => {
      if (!monthBucketMap.has(ym)) {
        monthBucketMap.set(ym, {
          billingMonth: ym,
          label: formatMonthLabel(ym),
          billedAmount: 0,
          collectedAmount: 0,
          outstandingAmount: 0,
          billCount: 0,
          paidCount: 0,
          partialCount: 0,
          unpaidCount: 0
        });
      }
      return monthBucketMap.get(ym);
    };

    filteredBills.forEach(b => {
      const ym = String(b.billingMonth || (b.billDate ? String(b.billDate).slice(0, 7) : 'Unknown'));
      const bucket = ensureMonthBucket(ym);
      bucket.billedAmount += Number(b.currentRent) || 0;
      bucket.outstandingAmount += Number(b.currentBillRemaining) || 0;
      bucket.billCount += 1;
      if (b.paymentStatus === 'paid') bucket.paidCount += 1;
      else if (b.paymentStatus === 'partial') bucket.partialCount += 1;
      else bucket.unpaidCount += 1;
    });

    monthlyRentPaymentsFiltered.forEach(p => {
      const payDate = normalizeDateOnly(p.paymentDate);
      const ym = payDate ? payDate.slice(0, 7) : String(p.billingPeriod || 'Unknown');
      const bucket = ensureMonthBucket(ym);
      bucket.collectedAmount += Number(p.amount) || 0;
    });
    prorationRentRefundsFiltered.forEach(p => {
      const payDate = normalizeDateOnly(p.paymentDate);
      const ym = payDate ? payDate.slice(0, 7) : String(p.billingPeriod || 'Unknown');
      const bucket = ensureMonthBucket(ym);
      bucket.collectedAmount = Math.max(0, bucket.collectedAmount - (Number(p.amount) || 0));
    });

    const monthlyCollectionMonths = Array.from(monthBucketMap.values())
      .sort((a, b) => a.billingMonth.localeCompare(b.billingMonth));

    const monthlyCollectionTotals = monthlyCollectionMonths.reduce((acc, m) => {
      acc.billedAmount += m.billedAmount;
      acc.collectedAmount += m.collectedAmount;
      acc.outstandingAmount += m.outstandingAmount;
      acc.billCount += m.billCount;
      acc.paidCount += m.paidCount;
      acc.partialCount += m.partialCount;
      acc.unpaidCount += m.unpaidCount;
      return acc;
    }, { billedAmount: 0, collectedAmount: 0, outstandingAmount: 0, billCount: 0, paidCount: 0, partialCount: 0, unpaidCount: 0 });

    // 3A-2. Payment Collection Details (Actual monthly_rent payments & bill allocations)
    const billByIdMap = new Map();
    decoratedAllBills.forEach(b => billByIdMap.set(b.id, b));
    const paymentCollectionRows = [];
    monthlyRentPaymentsFiltered.forEach(p => {
      const t = tenantMap.get(p.pgTenantId);
      const pg = pgMap.get(p.pgId);
      const parentBill = p.pgBillId ? billByIdMap.get(p.pgBillId) : null;
      const roomNumber = p.roomNumber || (t && t.roomNumber) || (parentBill && parentBill.roomNumber) || '—';
      const bedNumber = p.bedNumber || (t && t.bedNumber) || (parentBill && parentBill.bedNumber) || '—';
      const paymentDate = normalizeDateOnly(p.paymentDate) || (p.createdAt ? String(p.createdAt).slice(0, 10) : '—');
      const paymentMethod = p.paymentMethod || '—';
      const isCash = String(paymentMethod).toLowerCase() === 'cash';
      const utrRef = p.transactionReference ? String(p.transactionReference).trim() : (isCash ? 'Cash (No UTR)' : '—');
      const allocs = Array.isArray(p.allocations) ? p.allocations : [];
      const allocSum = allocs.reduce((s, a) => s + (Number(a.amount) || 0), 0);

      if (allocs.length > 0 && Math.abs(allocSum - (Number(p.amount) || 0)) < 0.01) {
        allocs.forEach(a => {
          const aBill = a.billId ? billByIdMap.get(a.billId) : parentBill;
          paymentCollectionRows.push({
            paymentId: p.id,
            receiptNumber: p.receiptNumber || '—',
            tenantName: p.tenantName || (t && t.name) || '—',
            pgId: p.pgId,
            pgName: (pg && pg.name) || p.pgName || '—',
            roomNumber,
            bedNumber,
            paymentDate,
            amountReceived: Number(a.amount) || 0,
            paymentMethod,
            transactionReference: utrRef,
            relatedBillMonth: a.billingMonth || p.billingPeriod || (aBill && aBill.billingMonth) || '—',
            billNumber: a.billNumber || p.billNumber || (aBill && aBill.billNumber) || '—'
          });
        });
      } else {
        paymentCollectionRows.push({
          paymentId: p.id,
          receiptNumber: p.receiptNumber || '—',
          tenantName: p.tenantName || (t && t.name) || '—',
          pgId: p.pgId,
          pgName: (pg && pg.name) || p.pgName || '—',
          roomNumber,
          bedNumber,
          paymentDate,
          amountReceived: Number(p.amount) || 0,
          paymentMethod,
          transactionReference: utrRef,
          relatedBillMonth: p.billingPeriod || (parentBill && parentBill.billingMonth) || '—',
          billNumber: p.billNumber || (parentBill && parentBill.billNumber) || '—'
        });
      }
    });
    paymentCollectionRows.sort((a, b) => String(b.paymentDate || '').localeCompare(String(a.paymentDate || '')));

    // 3B. Outstanding Report (Tenant-wise unpaid bill balances, zero double count + audit columns)
    const outstandingRows = [];
    const seenOutstandingTenants = new Set();
    tenants.forEach(t => {
      const tBills = (billsByTenantFiltered.get(t.id) || []).filter(b => (Number(b.currentBillRemaining) || 0) > 0);
      if (tBills.length === 0) return;
      seenOutstandingTenants.add(t.id);
      const sorted = tBills.slice().sort((a, b) => String(a.billingMonth || '').localeCompare(String(b.billingMonth || '')));
      const outAmt = sorted.reduce((s, b) => s + (Number(b.currentBillRemaining) || 0), 0);
      const origAmt = sorted.reduce((s, b) => s + (Number(b.currentRent) || 0), 0);
      const paidAmt = sorted.reduce((s, b) => s + (Number(b.currentBillPaid) || 0), 0);
      const oldestDueDate = normalizeDateOnly(sorted[0].dueDate) || (sorted[0].billingMonth ? `${sorted[0].billingMonth}-10` : '—');
      const allTPays = (paymentsByTenantAll.get(t.id) || [])
        .filter(p => p.paymentCategory === 'monthly_rent')
        .slice()
        .sort((a, b) => String(b.paymentDate || b.createdAt || '').localeCompare(String(a.paymentDate || a.createdAt || '')));
      const hasPartial = sorted.some(b => b.paymentStatus === 'partial');
      const pg = pgMap.get(t.pgId);
      outstandingRows.push({
        pgTenantId: t.id,
        tenantName: t.name || '—',
        contact: t.mobile || t.mobileNumber || '—',
        pgId: t.pgId,
        pgName: (pg && pg.name) || sorted[0].pgName || '—',
        roomNumber: t.roomNumber || sorted[0].roomNumber || '—',
        bedNumber: t.bedNumber || sorted[0].bedNumber || '—',
        dueDate: oldestDueDate,
        pendingDays: calcPendingDays(oldestDueDate),
        originalBillAmount: origAmt,
        totalPaid: paidAmt,
        outstandingAmount: outAmt,
        oldestPendingMonth: sorted[0].billingMonth || '—',
        lastPaymentDate: allTPays[0] ? (normalizeDateOnly(allTPays[0].paymentDate) || '—') : 'None',
        lastPaymentAmount: allTPays[0] ? (Number(allTPays[0].amount) || 0) : 0,
        paymentStatus: hasPartial ? 'partial' : 'unpaid',
        unpaidBillsCount: sorted.length
      });
    });

    // Edge case: bills whose tenant record was soft-removed
    filteredBills.forEach(b => {
      if ((Number(b.currentBillRemaining) || 0) > 0 && !seenOutstandingTenants.has(b.pgTenantId)) {
        seenOutstandingTenants.add(b.pgTenantId);
        const pg = pgMap.get(b.pgId);
        const oldestDueDate = normalizeDateOnly(b.dueDate) || (b.billingMonth ? `${b.billingMonth}-10` : '—');
        outstandingRows.push({
          pgTenantId: b.pgTenantId,
          tenantName: b.tenantName || 'Former Tenant',
          contact: b.tenantMobile || '—',
          pgId: b.pgId,
          pgName: (pg && pg.name) || b.pgName || '—',
          roomNumber: b.roomNumber || '—',
          bedNumber: b.bedNumber || '—',
          dueDate: oldestDueDate,
          pendingDays: calcPendingDays(oldestDueDate),
          originalBillAmount: Number(b.currentRent) || 0,
          totalPaid: Number(b.currentBillPaid) || 0,
          outstandingAmount: Number(b.currentBillRemaining) || 0,
          oldestPendingMonth: b.billingMonth || '—',
          lastPaymentDate: 'None',
          lastPaymentAmount: 0,
          paymentStatus: b.paymentStatus === 'partial' ? 'partial' : 'unpaid',
          unpaidBillsCount: 1
        });
      }
    });
    outstandingRows.sort((a, b) => b.outstandingAmount - a.outstandingAmount);

    // 3C. Advance Rent Report (Strictly Separate from Monthly Rent)
    const advanceRows = [];
    tenants.forEach(t => {
      const isAdvCat = (c) => c === 'advance_rent' || c === 'transfer_advance_collection';
      const isAdvRefCat = (c) => c === 'transfer_advance_refund' || c === 'advance_rent_refund';
      const tAdvPays = (paymentsByTenantFiltered.get(t.id) || []).filter(p => isAdvCat(p.paymentCategory));
      const tAdvRefPays = (paymentsByTenantFiltered.get(t.id) || []).filter(p => isAdvRefCat(p.paymentCategory));
      const expectedAdv = Number(t.advanceDueAmount || 0);
      const allTimeAdvPays = (paymentsByTenantAll.get(t.id) || []).filter(p => isAdvCat(p.paymentCategory));
      const allTimeAdvRefPays = (paymentsByTenantAll.get(t.id) || []).filter(p => isAdvRefCat(p.paymentCategory));
      const received = filters.periodMode === 'all'
        ? (allTimeAdvPays.length > 0 ? allTimeAdvPays.reduce((s, p) => s + (Number(p.amount) || 0), 0) : Number(t.advancePaidAmount || 0))
        : tAdvPays.reduce((s, p) => s + (Number(p.amount) || 0), 0);
      const advRefunded = (filters.periodMode === 'all' ? allTimeAdvRefPays : tAdvRefPays)
        .reduce((s, p) => s + (Number(p.amount) || 0), 0);

      if (filters.periodMode !== 'all' && tAdvPays.length === 0 && tAdvRefPays.length === 0) return;
      if (filters.periodMode === 'all' && expectedAdv <= 0 && received <= 0) return;

      const pg = pgMap.get(t.pgId);
      // Only report advance utilization if explicitly recorded on tenant or advance_utilization entries
      const recordedUtilized = Number(t.advanceUtilizedAmount || t.advanceAppliedAmount || 0);
      const availableAdvCredits = (state.pgAdvanceCredits || [])
        .filter(c => c.pgTenantId === t.id && c.status === 'available' && isRecordAccessibleForOwner(c, ctx))
        .reduce((s, c) => s + (c.advanceCreditSlice !== undefined ? Math.max(0, Number(c.advanceCreditSlice || 0)) : Math.max(0, Number(c.amount || 0))), 0);
      const utilizedVal = (recordedUtilized + advRefunded) > 0 ? (recordedUtilized + advRefunded) : null;
      const latestPay = (tAdvPays.length > 0 ? tAdvPays : allTimeAdvPays)
        .slice()
        .sort((a, b) => String(b.paymentDate || '').localeCompare(String(a.paymentDate || '')))[0];
      const txDate = latestPay ? (normalizeDateOnly(latestPay.paymentDate) || '—') : (normalizeDateOnly(t.moveInDate) || '—');

      advanceRows.push({
        pgTenantId: t.id,
        tenantName: t.name || '—',
        pgId: t.pgId,
        pgName: (pg && pg.name) || '—',
        roomNumber: t.roomNumber || '—',
        bedNumber: t.bedNumber || '—',
        expectedAdvance: expectedAdv,
        advancePaid: received,
        advanceRemaining: Math.max(0, expectedAdv - Number(t.advancePaidAmount ?? Math.max(0, received - advRefunded))),
        advanceStatus: t.advancePaymentStatus || (received >= expectedAdv && expectedAdv > 0 ? 'paid' : (received > 0 ? 'partial' : 'unpaid')),
        lastPaymentDate: txDate,
        transactionDate: txDate,
        paymentMethod: latestPay ? (latestPay.paymentMethod || '—') : '—',
        transactionReference: latestPay ? (latestPay.transactionReference || '—') : '—',
        utilizationSupported: utilizedVal !== null,
        advanceUtilized: utilizedVal,
        advanceUtilizedNumeric: recordedUtilized + advRefunded,
        committedAdvanceCredit: availableAdvCredits,
        remainingAdvanceBalance: Math.max(0, received - advRefunded - recordedUtilized - availableAdvCredits),
        payments: tAdvPays.length > 0 ? tAdvPays : allTimeAdvPays
      });
    });

    const totalAdvanceHeld = advanceRows.reduce((s, r) => s + r.advancePaid, 0);
    const totalAdvanceExpected = advanceRows.reduce((s, r) => s + r.expectedAdvance, 0);
    const totalAdvanceRemaining = advanceRows.reduce((s, r) => s + r.advanceRemaining, 0);
    const totalAdvanceUtilized = advanceRows.reduce((s, r) => s + r.advanceUtilizedNumeric, 0);
    const totalRemainingAdvanceBalance = advanceRows.reduce((s, r) => s + r.remainingAdvanceBalance, 0);

    // 3D. Security Deposit Report (Separate Escrow / Liability, NEVER Rent Income)
    const depositRows = [];
    tenants.forEach(t => {
      const tDepPays = (paymentsByTenantFiltered.get(t.id) || []).filter(p => p.paymentCategory === 'security_deposit');
      const tRefundPays = (paymentsByTenantFiltered.get(t.id) || []).filter(p => p.paymentCategory === 'security_deposit_refund');
      const allTimeDepPays = (paymentsByTenantAll.get(t.id) || []).filter(p => p.paymentCategory === 'security_deposit');
      const allTimeRefundPays = (paymentsByTenantAll.get(t.id) || []).filter(p => p.paymentCategory === 'security_deposit_refund');

      const depExpected = Number(t.securityDepositAmount || 0);
      const amountReceived = filters.periodMode === 'all'
        ? (allTimeDepPays.length > 0 ? allTimeDepPays.reduce((s, p) => s + (Number(p.amount) || 0), 0) : Number(t.securityDepositPaidAmount || 0))
        : tDepPays.reduce((s, p) => s + (Number(p.amount) || 0), 0);

      // Strictly only recorded refunds, never invented
      const refundFromPayments = (filters.periodMode === 'all' ? allTimeRefundPays : tRefundPays)
        .reduce((s, p) => s + (Number(p.amount) || 0), 0);
      const explicitRefundField = filters.periodMode === 'all' ? Number(t.securityDepositRefundedAmount || 0) : 0;
      const amountRefunded = refundFromPayments > 0 ? refundFromPayments : (explicitRefundField > 0 ? explicitRefundField : 0);

      if (filters.periodMode !== 'all' && tDepPays.length === 0 && tRefundPays.length === 0) return;
      if (filters.periodMode === 'all' && depExpected <= 0 && amountReceived <= 0) return;

      const pg = pgMap.get(t.pgId);
      const latestDepPay = (tDepPays.length > 0 ? tDepPays : allTimeDepPays)
        .slice()
        .sort((a, b) => String(b.paymentDate || '').localeCompare(String(a.paymentDate || '')))[0];
      const latestRefundPay = (tRefundPays.length > 0 ? tRefundPays : allTimeRefundPays)
        .slice()
        .sort((a, b) => String(b.paymentDate || '').localeCompare(String(a.paymentDate || '')))[0];
      const collectionDate = latestDepPay ? (normalizeDateOnly(latestDepPay.paymentDate) || '—') : (normalizeDateOnly(t.moveInDate) || '—');
      const refundDate = amountRefunded > 0
        ? (latestRefundPay ? (normalizeDateOnly(latestRefundPay.paymentDate) || '—') : (normalizeDateOnly(t.securityDepositRefundDate) || 'Recorded'))
        : 'Not Refunded';

      depositRows.push({
        pgTenantId: t.id,
        tenantName: t.name || '—',
        pgId: t.pgId,
        pgName: (pg && pg.name) || '—',
        roomNumber: t.roomNumber || '—',
        bedNumber: t.bedNumber || '—',
        depositExpected: depExpected,
        amountReceived,
        amountRefunded,
        remainingDepositBalance: Math.max(0, amountReceived - amountRefunded),
        refundable: t.securityDepositRefundable !== false,
        status: t.securityDepositStatus || (amountReceived >= depExpected && depExpected > 0 ? 'paid' : (amountReceived > 0 ? 'partial' : 'unpaid')),
        lastPaymentDate: collectionDate,
        collectionDate,
        refundDate,
        transactionReference: latestDepPay ? (latestDepPay.transactionReference || '—') : '—'
      });
    });

    const totalDepositsReceived = depositRows.reduce((s, r) => s + r.amountReceived, 0);
    const totalDepositsRefunded = depositRows.reduce((s, r) => s + r.amountRefunded, 0);
    const totalDepositsHeld = depositRows.reduce((s, r) => s + r.remainingDepositBalance, 0);

    // 4. Occupancy Analytics (Room-wise, Sharing-type-wise, PG-wise)
    const roomWiseOccupancy = rooms
      .slice()
      .sort((a, b) => String(a.roomNumber || '').localeCompare(String(b.roomNumber || ''), undefined, { numeric: true }))
      .map(r => {
        const rBeds = bedsByRoom.get(r.id) || [];
        const rTotal = rBeds.length > 0 ? rBeds.length : (Number(r.totalBeds) || 0);
        const rOccupied = rBeds.length > 0 ? rBeds.filter(b => b.status === 'occupied').length : Math.min(rTotal, (activeTenantsByRoom.get(r.id) || []).length);
        const rInactive = rBeds.filter(b => b.status === 'inactive').length;
        const rVacant = rBeds.length > 0 ? rBeds.filter(b => b.status === 'vacant' || !b.status).length : Math.max(0, rTotal - rOccupied);
        const pg = pgMap.get(r.pgId);
        return {
          roomId: r.id,
          pgId: r.pgId,
          pgName: (pg && pg.name) || '—',
          roomNumber: r.roomNumber || '—',
          floor: r.floor || 'Ground Floor',
          sharingType: normalizeSharingLabel(r, rTotal),
          totalBeds: rTotal,
          occupiedBeds: rOccupied,
          vacantBeds: rVacant,
          inactiveBeds: rInactive,
          occupancyPercent: rTotal > 0 ? Math.round((rOccupied / rTotal) * 100) : 0
        };
      });

    const sharingOccMap = new Map();
    roomWiseOccupancy.forEach(rw => {
      const k = rw.sharingType;
      if (!sharingOccMap.has(k)) {
        sharingOccMap.set(k, { sharingType: k, roomsCount: 0, totalBeds: 0, occupiedBeds: 0, vacantBeds: 0, inactiveBeds: 0 });
      }
      const bucket = sharingOccMap.get(k);
      bucket.roomsCount += 1;
      bucket.totalBeds += rw.totalBeds;
      bucket.occupiedBeds += rw.occupiedBeds;
      bucket.vacantBeds += rw.vacantBeds;
      bucket.inactiveBeds += rw.inactiveBeds;
    });
    const sharingWiseOccupancy = Array.from(sharingOccMap.values()).map(s => ({
      ...s,
      occupancyPercent: s.totalBeds > 0 ? Math.round((s.occupiedBeds / s.totalBeds) * 100) : 0
    }));

    // PG-wise comparison (always evaluates across all owner PGs or scoped PG cleanly)
    const pgWiseReports = scopedPgs.map(pg => {
      const pRooms = rooms.filter(r => r.pgId === pg.id);
      const pBeds = bedsByPg.get(pg.id) || [];
      const pTenants = activeTenantsByPg.get(pg.id) || [];
      const pTotalBeds = pBeds.length > 0 ? pBeds.length : pRooms.reduce((s, r) => s + (Number(r.totalBeds) || 0), 0);
      const pOccupied = pBeds.length > 0 ? pBeds.filter(b => b.status === 'occupied').length : Math.min(pTotalBeds, pTenants.length);
      const pVacant = pBeds.length > 0 ? pBeds.filter(b => b.status === 'vacant' || !b.status).length : Math.max(0, pTotalBeds - pOccupied);
      const pBills = filteredBills.filter(b => b.pgId === pg.id);
      const pPays = monthlyRentPaymentsFiltered.filter(p => p.pgId === pg.id);
      const pAdvRows = advanceRows.filter(r => r.pgId === pg.id);
      const pDepRows = depositRows.filter(r => r.pgId === pg.id);

      return {
        pgId: pg.id,
        pgName: pg.name,
        pgType: pg.pgType || 'Co-living',
        foodAvailability: pg.foodAvailability || 'Both',
        totalRooms: pRooms.length,
        totalBeds: pTotalBeds,
        occupiedBeds: pOccupied,
        vacantBeds: pVacant,
        occupancyPercent: pTotalBeds > 0 ? Math.round((pOccupied / pTotalBeds) * 100) : 0,
        activeTenants: pTenants.length,
        expectedMonthlyRent: pTenants.reduce((s, t) => s + (Number(t.applicableMonthlyRent ?? t.monthlyRent ?? t.rent) || 0), 0),
        monthlyRentBilled: pBills.reduce((s, b) => s + (Number(b.currentRent) || 0), 0),
        monthlyRentCollected: pPays.reduce((s, p) => s + (Number(p.amount) || 0), 0),
        outstandingAmount: pBills.reduce((s, b) => s + (Number(b.currentBillRemaining) || 0), 0),
        advanceRentHeld: pAdvRows.reduce((s, r) => s + r.advancePaid, 0),
        securityDepositsHeld: pDepRows.reduce((s, r) => s + r.remainingDepositBalance, 0)
      };
    });

    // 5. Tenant Analytics (Excludes private ID numbers such as Aadhaar/PAN/Passport)
    const allTenantAnalyticsRows = tenants.map(t => {
      const pg = pgMap.get(t.pgId);
      const room = roomMap.get(t.roomId);
      const tBills = billsByTenantFiltered.get(t.id) || [];
      const tMonthlyPays = (paymentsByTenantFiltered.get(t.id) || []).filter(p => p.paymentCategory === 'monthly_rent');
      const billedTotal = tBills.reduce((s, b) => s + (Number(b.currentRent) || 0), 0);
      const paidTotal = tMonthlyPays.reduce((s, p) => s + (Number(p.amount) || 0), 0);
      const outstandingBal = tBills.reduce((s, b) => s + (Number(b.currentBillRemaining) || 0), 0);
      const sharingLabel = t.sharingType || normalizeSharingLabel(room, 1);
      const applicableRent = Number(t.applicableMonthlyRent ?? t.monthlyRent ?? t.rent ?? 0);
      const paySt = outstandingBal > 0 ? (paidTotal > 0 ? 'partial' : 'unpaid') : (billedTotal > 0 ? 'paid' : (t.advancePaymentStatus || t.paymentStatus || 'unpaid'));

      return {
        pgTenantId: t.id,
        tenantName: t.name || '—',
        contact: t.mobile || t.mobileNumber || '—',
        email: t.email || '—',
        pgId: t.pgId,
        pgName: (pg && pg.name) || '—',
        roomNumber: t.roomNumber || (room && room.roomNumber) || '—',
        bedNumber: t.bedNumber || '—',
        sharingType: sharingLabel,
        foodPreference: t.foodPreference || 'With Food',
        applicableMonthlyRent: applicableRent,
        tenantStatus: String(t.status || 'active').toLowerCase(),
        advanceStatus: t.advancePaymentStatus || t.paymentStatus || 'unpaid',
        depositStatus: t.securityDepositStatus || 'unpaid',
        totalMonthlyRentBilled: billedTotal,
        totalRentPaid: paidTotal,
        outstandingBalance: outstandingBal,
        paymentStatus: paySt
      };
    });

    const filteredTenantAnalyticsRows = allTenantAnalyticsRows.filter(row => {
      if (filters.foodPreference !== 'all' && row.foodPreference !== filters.foodPreference) return false;
      if (filters.sharingType !== 'all' && row.sharingType !== filters.sharingType) return false;
      if (filters.tenantStatus !== 'all' && row.tenantStatus !== filters.tenantStatus) return false;
      if (filters.paymentStatus !== 'all' && row.paymentStatus !== filters.paymentStatus) return false;
      if (filters.search) {
        const hay = `${row.tenantName} ${row.contact} ${row.pgName} ${row.roomNumber} ${row.bedNumber}`.toLowerCase();
        if (!hay.includes(filters.search)) return false;
      }
      return true;
    });

    // 6. Food & Sharing Insights (strictly uses each active tenant's historical applicableMonthlyRent)
    const withFoodTenants = activeTenants.filter(t => String(t.foodPreference || 'With Food') === 'With Food');
    const withoutFoodTenants = activeTenants.filter(t => String(t.foodPreference || '') === 'Without Food');
    const totalActiveFoodTenants = activeTenants.length;
    const withFoodPercent = totalActiveFoodTenants > 0 ? Math.round((withFoodTenants.length / totalActiveFoodTenants) * 100) : 0;
    const withoutFoodPercent = totalActiveFoodTenants > 0 ? (100 - withFoodPercent) : 0;

    const sharingInsightMap = new Map();
    sharingWiseOccupancy.forEach(s => {
      sharingInsightMap.set(s.sharingType, {
        sharingType: s.sharingType,
        roomsCount: s.roomsCount,
        totalBeds: s.totalBeds,
        occupiedBeds: s.occupiedBeds,
        vacantBeds: s.vacantBeds,
        occupancyPercent: s.occupancyPercent,
        tenantCount: 0,
        withFoodCount: 0,
        withoutFoodCount: 0,
        totalApplicableRent: 0,
        withFoodRentSum: 0,
        withoutFoodRentSum: 0,
        configuredWithFoodRent: null,
        configuredWithoutFoodRent: null
      });
    });

    // Gather configured rents purely for side-by-side comparison without rewriting tenant rent
    scopedPgs.forEach(pg => {
      const cfgs = svc && typeof svc.getPgSharingConfigs === 'function' ? svc.getPgSharingConfigs(pg) : (pg.sharingConfigs || []);
      cfgs.forEach(c => {
        const label = c.sharingName;
        if (!sharingInsightMap.has(label)) {
          sharingInsightMap.set(label, {
            sharingType: label, roomsCount: 0, totalBeds: 0, occupiedBeds: 0, vacantBeds: 0, occupancyPercent: 0,
            tenantCount: 0, withFoodCount: 0, withoutFoodCount: 0, totalApplicableRent: 0, withFoodRentSum: 0, withoutFoodRentSum: 0,
            configuredWithFoodRent: null, configuredWithoutFoodRent: null
          });
        }
        const item = sharingInsightMap.get(label);
        if (item.configuredWithFoodRent === null && Number(c.withFoodRent) > 0) item.configuredWithFoodRent = Number(c.withFoodRent);
        if (item.configuredWithoutFoodRent === null && Number(c.withoutFoodRent) > 0) item.configuredWithoutFoodRent = Number(c.withoutFoodRent);
      });
    });

    activeTenants.forEach(t => {
      const room = roomMap.get(t.roomId);
      const label = t.sharingType || normalizeSharingLabel(room, 1);
      if (!sharingInsightMap.has(label)) {
        sharingInsightMap.set(label, {
          sharingType: label, roomsCount: 0, totalBeds: 0, occupiedBeds: 0, vacantBeds: 0, occupancyPercent: 0,
          tenantCount: 0, withFoodCount: 0, withoutFoodCount: 0, totalApplicableRent: 0, withFoodRentSum: 0, withoutFoodRentSum: 0,
          configuredWithFoodRent: null, configuredWithoutFoodRent: null
        });
      }
      const item = sharingInsightMap.get(label);
      const rent = Number(t.applicableMonthlyRent ?? t.monthlyRent ?? t.rent ?? 0);
      item.tenantCount += 1;
      item.totalApplicableRent += rent;
      if (String(t.foodPreference || 'With Food') === 'Without Food') {
        item.withoutFoodCount += 1;
        item.withoutFoodRentSum += rent;
      } else {
        item.withFoodCount += 1;
        item.withFoodRentSum += rent;
      }
    });

    const sharingDistribution = Array.from(sharingInsightMap.values()).map(item => ({
      ...item,
      avgActualRent: item.tenantCount > 0 ? Math.round(item.totalApplicableRent / item.tenantCount) : 0,
      withFoodAvgActualRent: item.withFoodCount > 0 ? Math.round(item.withFoodRentSum / item.withFoodCount) : 0,
      withoutFoodAvgActualRent: item.withoutFoodCount > 0 ? Math.round(item.withoutFoodRentSum / item.withoutFoodCount) : 0
    }));

    return {
      filters,
      ownerContext: ctx,
      scopedPgs,
      summary: {
        totalRentBilled,
        totalRentCollected,
        totalOutstanding,
        activeTenants: activeTenants.length,
        totalRooms,
        totalBeds,
        occupiedBeds,
        vacantBeds,
        inactiveBeds,
        occupancyPercent,
        advanceRentHeld: totalAdvanceHeld,
        securityDepositsHeld: totalDepositsHeld
      },
      monthlyCollection: {
        months: monthlyCollectionMonths,
        totals: monthlyCollectionTotals
      },
      paymentCollectionDetails: {
        rows: paymentCollectionRows,
        totalCollected: paymentCollectionRows.reduce((s, r) => s + r.amountReceived, 0),
        count: paymentCollectionRows.length
      },
      outstandingReport: {
        rows: outstandingRows,
        totalOriginalBillAmount: outstandingRows.reduce((s, r) => s + r.originalBillAmount, 0),
        totalPaidAmount: outstandingRows.reduce((s, r) => s + r.totalPaid, 0),
        totalOutstanding: outstandingRows.reduce((s, r) => s + r.outstandingAmount, 0),
        tenantsCount: outstandingRows.length
      },
      advanceRentReport: {
        rows: advanceRows,
        totalAdvanceHeld,
        totalAdvanceExpected,
        totalAdvanceRemaining,
        totalAdvanceUtilized,
        totalRemainingAdvanceBalance
      },
      securityDepositReport: {
        rows: depositRows,
        totalDepositsReceived,
        totalDepositsRefunded,
        totalDepositsHeld
      },
      occupancyAnalytics: {
        summary: { totalRooms, totalBeds, occupiedBeds, vacantBeds, inactiveBeds, occupancyPercent },
        roomWise: roomWiseOccupancy,
        sharingWise: sharingWiseOccupancy,
        pgWise: pgWiseReports
      },
      tenantAnalytics: {
        allRows: allTenantAnalyticsRows,
        rows: filteredTenantAnalyticsRows,
        totals: filteredTenantAnalyticsRows.reduce((acc, r) => {
          acc.applicableMonthlyRent += r.applicableMonthlyRent;
          acc.totalMonthlyRentBilled += r.totalMonthlyRentBilled;
          acc.totalRentPaid += r.totalRentPaid;
          acc.outstandingBalance += r.outstandingBalance;
          return acc;
        }, { applicableMonthlyRent: 0, totalMonthlyRentBilled: 0, totalRentPaid: 0, outstandingBalance: 0 })
      },
      foodAndSharingInsights: {
        withFoodCount: withFoodTenants.length,
        withoutFoodCount: withoutFoodTenants.length,
        totalActiveTenants: activeTenants.length,
        withFoodPercent,
        withoutFoodPercent,
        sharingDistribution
      }
    };
  }

  function computeDashboardInsights(pgId, stateOverride, options) {
    const snap = computePgReportsSnapshot({ pgId: pgId || 'all', periodMode: 'all' }, stateOverride, options);
    const months = snap.monthlyCollection.months.slice(-6);

    // Compute last 6 months resident move-in occupancy progression using actual moveInDate & totalBeds
    const totalBeds = snap.summary.totalBeds || 0;
    const state = stateOverride || (getService() ? getService().state : null) || {};
    const pgIds = new Set(snap.scopedPgs.map(p => p.id));
    const tenants = (state.pgTenants || []).filter(t => pgIds.has(t.pgId) && (t.status === 'active' || !t.status));

    const trendMonths = months.map(m => m.billingMonth);
    if (trendMonths.length === 0) {
      const now = new Date();
      for (let i = 2; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        trendMonths.push(`${d.getFullYear()}-${pad2(d.getMonth() + 1)}`);
      }
    }

    const occupancyTrend = trendMonths.map((ym, idx) => {
      const monthEnd = getMonthEndDate(ym);
      const residentsByEnd = tenants.filter(t => {
        const moveIn = normalizeDateOnly(t.moveInDate || t.allocationDate || t.createdAt || '');
        return !moveIn || moveIn <= monthEnd;
      }).length;
      const pct = idx === trendMonths.length - 1
        ? snap.summary.occupancyPercent
        : (totalBeds > 0 ? Math.min(100, Math.round((residentsByEnd / totalBeds) * 100)) : 0);
      return {
        month: ym,
        label: formatMonthLabel(ym),
        occupiedCount: idx === trendMonths.length - 1 ? snap.summary.occupiedBeds : Math.min(totalBeds, residentsByEnd),
        totalBeds,
        occupancyPercent: pct
      };
    });

    return {
      summary: snap.summary,
      monthlyCollectionTrend: months,
      occupancyTrend,
      topOutstandingTenants: snap.outstandingReport.rows.slice(0, 5),
      outstandingTenantsCount: snap.outstandingReport.tenantsCount,
      foodInsights: snap.foodAndSharingInsights,
      sharingDistribution: snap.foodAndSharingInsights.sharingDistribution
    };
  }

  const api = {
    normalizeReportFilters,
    computePgReportsSnapshot,
    computeDashboardInsights,
    formatMonthLabel
  };

  if (typeof window !== 'undefined') {
    window.RentoraPGReports = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
