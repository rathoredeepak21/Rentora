/**
 * RENTORA PG MANAGEMENT MODULE - BILLING & PDF ARCHITECTURE (PHASE 1)
 * Dedicated PG billing & PDF summary generator, isolated from Property Management.
 */

(function () {
  'use strict';

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildPgSummaryPdfHtml(pg, stats, rooms, tenants, settings) {
    const generatedAt = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });

    const businessTitle = (settings && settings.businessName) || pg.name || 'Rentora PG Management';
    const upiText = (settings && settings.upiId) ? `UPI ID: ${escapeHtml(settings.upiId)}` : 'Direct Owner Settlement';

    const roomRowsHtml = rooms.length > 0
      ? rooms.map(r => `
          <tr>
            <td style="padding:8px 10px;border-bottom:1px solid #E2E8F0;font-weight:700;">${escapeHtml(r.roomNumber)}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #E2E8F0;">${escapeHtml(r.sharingType)}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #E2E8F0;">${r.totalBeds}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #E2E8F0;color:#059669;font-weight:700;">${r.occupiedBeds}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #E2E8F0;color:#D97706;font-weight:700;">${r.vacantBeds}</td>
          </tr>
        `).join('')
      : `<tr><td colspan="5" style="padding:14px;text-align:center;color:#64748B;">No room records created yet for this PG.</td></tr>`;

    const tenantRowsHtml = tenants.length > 0
      ? tenants.map(t => `
          <tr>
            <td style="padding:8px 10px;border-bottom:1px solid #E2E8F0;font-weight:600;">${escapeHtml(t.name)}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #E2E8F0;">Room ${escapeHtml(t.roomNumber || '—')} • ${escapeHtml(t.bedNumber || '—')}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #E2E8F0;text-transform:capitalize;">${escapeHtml(t.paymentStatus || 'pending')}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #E2E8F0;text-align:right;font-weight:700;">₹${Number(t.monthlyRent ?? t.rent ?? 0).toLocaleString('en-IN')}</td>
          </tr>
        `).join('')
      : `<tr><td colspan="4" style="padding:14px;text-align:center;color:#64748B;">No active PG tenants recorded yet.</td></tr>`;

    return `
      <div style="font-family:'Inter',Arial,sans-serif;color:#0F172A;padding:24px;background:#FFFFFF;max-width:780px;margin:0 auto;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #4F46E5;padding-bottom:16px;margin-bottom:20px;">
          <div>
            <div style="font-size:20px;font-weight:800;color:#312E81;">${escapeHtml(pg.name)}</div>
            <div style="font-size:12px;color:#475569;margin-top:4px;">${escapeHtml(pg.address || '')}</div>
            <div style="font-size:12px;color:#4F46E5;font-weight:600;margin-top:4px;">
              ${escapeHtml(pg.pgType || 'Co-living')} PG • ${escapeHtml(pg.foodAvailability || 'With Food')} • ${pg.totalFloors || 1} Floor(s)
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:11px;text-transform:uppercase;color:#64748B;font-weight:700;">PG Summary Report</div>
            <div style="font-size:13px;font-weight:700;margin-top:2px;">${escapeHtml(businessTitle)}</div>
            <div style="font-size:11px;color:#64748B;margin-top:2px;">Generated: ${generatedAt}</div>
            <div style="font-size:11px;color:#4F46E5;margin-top:2px;">${upiText}</div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-bottom:20px;">
          <div style="background:#EEF2FF;padding:10px;border-radius:8px;text-align:center;">
            <div style="font-size:16px;font-weight:800;color:#4338CA;">${stats.totalRooms}</div>
            <div style="font-size:10px;color:#475569;">Total Rooms</div>
          </div>
          <div style="background:#DCFCE7;padding:10px;border-radius:8px;text-align:center;">
            <div style="font-size:16px;font-weight:800;color:#059669;">${stats.totalBeds}</div>
            <div style="font-size:10px;color:#475569;">Total Beds</div>
          </div>
          <div style="background:#DBEAFE;padding:10px;border-radius:8px;text-align:center;">
            <div style="font-size:16px;font-weight:800;color:#2563EB;">${stats.occupiedBeds}</div>
            <div style="font-size:10px;color:#475569;">Occupied</div>
          </div>
          <div style="background:#FFEDD5;padding:10px;border-radius:8px;text-align:center;">
            <div style="font-size:16px;font-weight:800;color:#D97706;">${stats.vacantBeds}</div>
            <div style="font-size:10px;color:#475569;">Vacant</div>
          </div>
          <div style="background:#EDE9FE;padding:10px;border-radius:8px;text-align:center;">
            <div style="font-size:16px;font-weight:800;color:#5B21B6;">₹${Number(stats.expectedMonthlyIncome || 0).toLocaleString('en-IN')}</div>
            <div style="font-size:10px;color:#475569;">Expected / Mo</div>
          </div>
        </div>

        <h3 style="font-size:13px;font-weight:700;margin:0 0 8px;color:#1E293B;">Room &amp; Sharing Overview (${stats.occupancyPercent}% Occupied)</h3>
        <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:20px;border:1px solid #E2E8F0;">
          <thead>
            <tr style="background:#F8FAFC;color:#475569;">
              <th style="padding:8px 10px;text-align:left;border-bottom:1px solid #E2E8F0;">Room No.</th>
              <th style="padding:8px 10px;text-align:left;border-bottom:1px solid #E2E8F0;">Sharing Type</th>
              <th style="padding:8px 10px;text-align:left;border-bottom:1px solid #E2E8F0;">Total Beds</th>
              <th style="padding:8px 10px;text-align:left;border-bottom:1px solid #E2E8F0;">Occupied</th>
              <th style="padding:8px 10px;text-align:left;border-bottom:1px solid #E2E8F0;">Vacant</th>
            </tr>
          </thead>
          <tbody>${roomRowsHtml}</tbody>
        </table>

        <h3 style="font-size:13px;font-weight:700;margin:0 0 8px;color:#1E293B;">Active PG Residents</h3>
        <table style="width:100%;border-collapse:collapse;font-size:12px;border:1px solid #E2E8F0;">
          <thead>
            <tr style="background:#F8FAFC;color:#475569;">
              <th style="padding:8px 10px;text-align:left;border-bottom:1px solid #E2E8F0;">Tenant Name</th>
              <th style="padding:8px 10px;text-align:left;border-bottom:1px solid #E2E8F0;">Room &amp; Bed</th>
              <th style="padding:8px 10px;text-align:left;border-bottom:1px solid #E2E8F0;">Status</th>
              <th style="padding:8px 10px;text-align:right;border-bottom:1px solid #E2E8F0;">Monthly Rent</th>
            </tr>
          </thead>
          <tbody>${tenantRowsHtml}</tbody>
        </table>

        <div style="margin-top:24px;padding-top:12px;border-top:1px solid #E2E8F0;font-size:11px;color:#64748B;text-align:center;">
          Rentora PG Management Module • Isolated PG Summary &amp; Billing Architecture
        </div>
      </div>
    `;
  }

  async function downloadPgSummaryPdf() {
    const svc = window.RentoraPGService;
    if (!svc || !svc.state.activePgProperty) {
      if (typeof window.showRentoraToast === 'function') {
        window.showRentoraToast('Please add or select a PG property first.', 'error');
      }
      return;
    }

    const pg = svc.state.activePgProperty;
    const stats = svc.computePgDashboardStats(pg.id);
    const rooms = svc.computePgRoomOverview(pg.id);
    const tenants = svc.getRecentPgTenants(pg.id, 25);
    const settings = svc.state.pgSettings;

    const html = buildPgSummaryPdfHtml(pg, stats, rooms, tenants, settings);
    const safeName = (pg.name || 'PG-Property').replace(/[^a-zA-Z0-9_-]/g, '_');

    if (typeof window.html2pdf !== 'undefined') {
      const container = document.createElement('div');
      container.innerHTML = html;
      container.style.position = 'fixed';
      container.style.left = '-9999px';
      container.style.top = '0';
      document.body.appendChild(container);

      try {
        await window.html2pdf().set({
          margin: 8,
          filename: `Rentora_${safeName}_Summary.pdf`,
          image: { type: 'jpeg', quality: 0.96 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        }).from(container.firstElementChild).save();
        if (typeof window.showRentoraToast === 'function') {
          window.showRentoraToast(`Downloaded PDF summary for ${pg.name}!`, 'success');
        }
      } finally {
        container.remove();
      }
    } else {
      const win = window.open('', '_blank');
      if (win) {
        win.document.write(`<!DOCTYPE html><html><head><title>${escapeHtml(pg.name)} Summary</title></head><body>${html}</body></html>`);
        win.document.close();
        win.print();
      }
    }
  }

  function formatBillingMonthReadable(ym) {
    if (!ym || !/^\d{4}-\d{2}$/.test(String(ym))) return String(ym || '—');
    const [y, m] = String(ym).split('-').map(Number);
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return `${months[(m - 1) % 12] || ''} ${y}`;
  }

  function formatInr(amount) {
    return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
  }

  function statusStyle(status) {
    const s = String(status || 'unpaid').toLowerCase();
    if (s === 'paid') return { label: 'PAID', bg: '#DCFCE7', fg: '#15803D', border: '#86EFAC' };
    if (s === 'partial') return { label: 'PARTIAL', bg: '#EEF2FF', fg: '#4338CA', border: '#C7D2FE' };
    return { label: 'UNPAID', bg: '#FEE2E2', fg: '#B91C1C', border: '#FECACA' };
  }

  function extractAdditionalCharges(bill) {
    if (!bill || typeof bill !== 'object') return [];
    const items = [];
    if (Array.isArray(bill.additionalCharges)) {
      bill.additionalCharges.forEach(c => {
        if (!c || typeof c !== 'object') return;
        const amt = Number(c.amount ?? c.charge ?? c.value ?? 0) || 0;
        if (amt !== 0) {
          items.push({
            label: String(c.label || c.description || c.title || c.name || 'Additional Charge').trim(),
            amount: amt
          });
        }
      });
    }
    const namedExtras = [
      { key: 'electricityCharge', alt: 'electricityCharges', label: 'Electricity Charges' },
      { key: 'waterCharge', alt: 'waterCharges', label: 'Water Charges' },
      { key: 'maintenanceCharge', alt: 'maintenanceCharges', label: 'Maintenance Charges' },
      { key: 'otherCharges', alt: 'extraCharges', label: 'Other Additional Charges' }
    ];
    namedExtras.forEach(def => {
      const val = Number(bill[def.key] ?? bill[def.alt] ?? 0) || 0;
      if (val > 0) items.push({ label: def.label, amount: val });
    });
    const scalarExtra = Number(bill.additionalChargesAmount ?? bill.additionalCharge ?? 0) || 0;
    if (scalarExtra > 0 && items.length === 0) {
      items.push({
        label: String(bill.additionalChargesNote || bill.additionalChargeLabel || 'Additional Charges').trim(),
        amount: scalarExtra
      });
    }
    return items;
  }

  function buildPgMonthlyBillPdfHtml(bill, pg, settings, billPayments) {
    const st = statusStyle(bill.paymentStatus);
    const safePg = (pg && (!pg.ownerId || !bill.ownerId || pg.ownerId === bill.ownerId)) ? pg : null;
    const safeSettings = (settings && (!settings.ownerId || !bill.ownerId || settings.ownerId === bill.ownerId)) ? settings : null;
    const pgName = (safePg && safePg.name) || bill.pgName || 'Rentora PG';
    const pgAddress = (safePg && safePg.address) || (safeSettings && safeSettings.address) || '';
    const ownerBusiness = (safeSettings && safeSettings.businessName) || pgName;
    const ownerPhone = (safeSettings && safeSettings.phone) || (safePg && safePg.contactPhone) || '';
    const ownerEmail = (safeSettings && safeSettings.email) || (safePg && safePg.contactEmail) || '';
    const ownerUpi = String((safePg && safePg.upiId) || (safeSettings && safeSettings.upiId) || '').trim();
    const payeeName = String((safePg && safePg.upiPayeeName) || (safeSettings && safeSettings.businessName) || pgName).trim();
    const instructions = (safeSettings && safeSettings.paymentInstructions) || 'Please clear PG monthly rent by the due date.';
    const termsText = (safeSettings && (safeSettings.terms || safeSettings.billTerms)) || bill.terms || '';
    const billNotes = bill.notes || '';
    const monthReadable = formatBillingMonthReadable(bill.billingMonth);
    const paidTotal = Number(bill.totalPaymentAllocated ?? bill.paidAmount ?? 0);
    const payments = Array.isArray(billPayments) ? billPayments : [];
    const creditApplied = Math.max(0, Number(bill.advanceCreditApplied || 0));
    const transferAdjApplied = Math.max(0, Number(bill.transferAdjustmentApplied || 0));
    const extraItems = extractAdditionalCharges(bill);
    const extraTotal = extraItems.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const baseTotal = Math.max(0, Number(bill.currentRent || 0) + transferAdjApplied + Number(bill.previousDue || 0) - creditApplied);
    const rawPayable = bill.totalPayable != null ? Number(bill.totalPayable) : Math.max(0, baseTotal + extraTotal);
    const computedTotalPayable = (extraTotal > 0 && rawPayable === baseTotal) ? (baseTotal + extraTotal) : rawPayable;
    const remainingAmt = (extraTotal > 0 && rawPayable === baseTotal)
      ? Math.max(0, computedTotalPayable - paidTotal)
      : Math.max(0, Number(bill.remainingAmount ?? (computedTotalPayable - paidTotal)));
    const isBillPaid = String(bill.paymentStatus || '').toLowerCase() === 'paid' || remainingAmt <= 0;
    const qrAmount = (!isBillPaid && remainingAmt > 0) ? remainingAmt : 0;
    const upiPayUri = (ownerUpi && qrAmount > 0)
      ? ('upi://pay?pa=' + ownerUpi + '&pn=' + encodeURIComponent(payeeName) + '&am=' + qrAmount + '&cu=INR')
      : '';
    const qrUrl = upiPayUri
      ? `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(upiPayUri)}`
      : '';

    const extraRowsHtml = extraItems.map(item => `
      <tr style="page-break-inside:avoid;break-inside:avoid;">
        <td style="padding:6px 10px;border-bottom:1px solid #E2E8F0;word-break:break-word;">${escapeHtml(item.label)}</td>
        <td style="padding:6px 10px;border-bottom:1px solid #E2E8F0;text-align:right;font-weight:700;white-space:nowrap;">${formatInr(item.amount)}</td>
      </tr>
    `).join('');

    const paymentRowsHtml = payments.length > 0
      ? payments.map((p, idx) => `
          <tr style="page-break-inside:avoid;break-inside:avoid;background:${idx % 2 === 1 ? '#F8FAFC' : '#FFFFFF'};">
            <td style="padding:5px 9px;border-bottom:1px solid #E2E8F0;white-space:nowrap;">${escapeHtml(p.paymentDate || '—')}</td>
            <td style="padding:5px 9px;border-bottom:1px solid #E2E8F0;font-family:monospace;white-space:nowrap;">${escapeHtml(p.receiptNumber || p.id || '—')}</td>
            <td style="padding:5px 9px;border-bottom:1px solid #E2E8F0;white-space:nowrap;">${escapeHtml(p.paymentMethod || 'Cash')}</td>
            <td style="padding:5px 9px;border-bottom:1px solid #E2E8F0;font-family:monospace;word-break:break-all;">${escapeHtml(p.transactionReference || '—')}</td>
            <td style="padding:5px 9px;border-bottom:1px solid #E2E8F0;text-align:right;font-weight:700;color:#15803D;white-space:nowrap;">${formatInr(p.amount)}</td>
          </tr>
        `).join('')
      : `<tr style="page-break-inside:avoid;break-inside:avoid;"><td colspan="5" style="padding:8px;text-align:center;color:#64748B;background:#F8FAFC;font-style:italic;">No payments recorded against this bill yet.</td></tr>`;

    const qrPaymentSectionHtml = qrUrl
      ? `
        <div class="pg-bill-flow-item pg-pdf-avoid pg-bill-qr-box" style="margin-top:2px;margin-bottom:8px;padding:9px 12px;background:#F8FAFC;border:1px solid #C7D2FE;border-radius:8px;text-align:center;">
          <div style="font-size:11.5px;font-weight:800;color:#3b49df;margin-bottom:6px;letter-spacing:0.2px;">Scan QR Code or copy UPI ID for payment</div>
          <div style="display:inline-flex;align-items:center;justify-content:center;gap:16px;flex-wrap:wrap;">
            <div style="background:#FFFFFF;padding:4px;border:1px solid #CBD5E1;border-radius:6px;width:96px;height:96px;display:flex;align-items:center;justify-content:center;">
              <img src="${escapeHtml(qrUrl)}" data-qr-url="${escapeHtml(qrUrl)}" crossorigin="anonymous" alt="UPI Payment QR Code" style="width:88px;height:88px;object-fit:contain;display:block;" />
            </div>
            <div style="text-align:left;min-width:190px;">
              <div style="font-size:9.5px;font-weight:700;text-transform:uppercase;color:#64748B;">Payable To</div>
              <div style="font-size:12px;font-weight:800;color:#0F172A;margin-bottom:3px;">${escapeHtml(payeeName)}</div>
              <div style="font-size:9.5px;font-weight:700;text-transform:uppercase;color:#64748B;">UPI ID</div>
              <div style="font-size:13px;font-weight:800;font-family:monospace;color:#1E1B4B;margin-bottom:4px;">${escapeHtml(ownerUpi)}</div>
              <div style="display:inline-block;background:#EEF2FF;border:1px solid #C7D2FE;color:#312E81;font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:999px;">Amount Due: ${formatInr(qrAmount)}</div>
            </div>
          </div>
          <div style="display:flex;justify-content:center;align-items:center;gap:6px;margin-top:7px;flex-wrap:wrap;">
            <span style="font-size:8.5px;font-weight:800;padding:2px 5px;border-radius:4px;color:#5f259f;border:1px solid #5f259f;background:#f5f0ff;">PhonePe</span>
            <span style="font-size:8.5px;font-weight:800;padding:2px 5px;border-radius:4px;color:#00baf2;border:1px solid #00baf2;background:#e0f7fe;">Paytm</span>
            <span style="font-size:8.5px;font-weight:800;padding:2px 5px;border-radius:4px;color:#1a73e8;border:1px solid #34a853;background:#f1f3f4;">G Pay</span>
            <span style="font-size:8.5px;font-weight:800;padding:2px 5px;border-radius:4px;color:#f47b20;border:1px solid #0b51a0;background:#fff5eb;">BHIM</span>
            <span style="font-size:8.5px;font-weight:800;padding:2px 5px;border-radius:4px;color:#ff9900;border:1px solid #111827;background:#fff8eb;">amazon pay</span>
            <span style="font-size:8.5px;font-weight:800;padding:2px 5px;border-radius:4px;color:#00539c;border:1px solid #00539c;background:#f0f7ff;">MobiKwik</span>
            <span style="font-size:8.5px;font-weight:800;padding:2px 5px;border-radius:4px;color:#ff3f1a;border:1px solid #ff3f1a;background:#fff1f0;">freecharge</span>
          </div>
        </div>
      `
      : '';

    const notesSectionHtml = (billNotes || termsText || (ownerUpi && isBillPaid) || instructions)
      ? `
        <div class="pg-bill-flow-item pg-pdf-avoid" style="margin-top:2px;font-size:10px;color:#475569;border-top:1px dashed #CBD5E1;padding-top:7px;display:flex;flex-direction:column;gap:4px;">
          ${(ownerUpi && isBillPaid) ? `<div style="background:#ECFDF5;border:1px solid #A7F3D0;border-radius:6px;padding:5px 9px;color:#065F46;"><strong>Payment Settled:</strong> Bill paid in full (UPI ID: <span style="font-family:monospace;font-weight:700;">${escapeHtml(ownerUpi)}</span>)${ownerPhone ? ` • Support: ${escapeHtml(ownerPhone)}` : ''}</div>` : ''}
          ${billNotes ? `<div style="word-break:break-word;"><strong>Bill Notes:</strong> ${escapeHtml(billNotes)}</div>` : ''}
          ${termsText ? `<div style="word-break:break-word;"><strong>Terms:</strong> ${escapeHtml(termsText)}</div>` : ''}
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;color:#64748B;">
            <span style="word-break:break-word;">${escapeHtml(instructions)}</span>
            <span>Rentora PG Management • Generated on demand</span>
          </div>
        </div>
      `
      : '';

    return `
      <div class="pg-pdf-doc pg-bill-pdf-root" data-doc-label="${escapeHtml(bill.billNumber || 'PG Monthly Bill')}" style="font-family:'Noto Sans Devanagari','Inter',Arial,sans-serif;color:#0F172A;padding:14px 18px;background:#FFFFFF;width:100%;max-width:720px;margin:0 auto;border:1px solid #E2E8F0;border-radius:10px;box-sizing:border-box;">
        <style>
          .pg-bill-pdf-root * { box-sizing: border-box; }
          .pg-bill-pdf-root thead { display: table-header-group; }
          .pg-bill-pdf-root tr, .pg-bill-pdf-root .pg-pdf-avoid { page-break-inside: avoid; break-inside: avoid; }
          .pg-bill-pdf-root .pg-bill-sec-title { page-break-after: avoid; break-after: avoid; }
        </style>
        <div class="pg-bill-flow-item pg-pdf-avoid" style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;border-bottom:2px solid #4F46E5;padding-bottom:10px;margin-bottom:10px;">
          <div style="min-width:0;flex:1;">
            <div style="display:inline-block;background:#4F46E5;color:#FFFFFF;font-size:9.5px;font-weight:800;padding:2px 9px;border-radius:999px;letter-spacing:0.05em;">RENTORA PG MANAGEMENT</div>
            <div style="font-size:18px;font-weight:800;color:#1E1B4B;margin-top:5px;word-break:break-word;">${escapeHtml(pgName)}</div>
            ${pgAddress ? `<div style="font-size:11px;color:#475569;margin-top:2px;word-break:break-word;">${escapeHtml(pgAddress)}</div>` : ''}
            <div style="font-size:11px;color:#475569;margin-top:2px;word-break:break-word;">
              ${escapeHtml(ownerBusiness)}${ownerPhone ? ` • ${escapeHtml(ownerPhone)}` : ''}${ownerEmail ? ` • ${escapeHtml(ownerEmail)}` : ''}${ownerUpi ? ` • UPI: ${escapeHtml(ownerUpi)}` : ''}
            </div>
          </div>
          <div style="text-align:right;flex-shrink:0;">
            <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#64748B;">Monthly Rent Bill</div>
            <div style="font-size:14px;font-weight:800;font-family:monospace;color:#0F172A;margin-top:1px;">${escapeHtml(bill.billNumber)}</div>
            <div style="font-size:11px;color:#475569;margin-top:2px;">Month: <strong>${escapeHtml(monthReadable)}</strong></div>
            <div style="font-size:10.5px;color:#475569;">Bill Date: ${escapeHtml(bill.billDate || '—')} • Due: ${escapeHtml(bill.dueDate || '—')}</div>
            <div style="margin-top:5px;">
              <span style="display:inline-block;padding:2px 10px;border-radius:999px;font-size:10px;font-weight:800;background:${st.bg};color:${st.fg};border:1px solid ${st.border};">${st.label}</span>
            </div>
          </div>
        </div>

        <div class="pg-bill-flow-item pg-pdf-avoid" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:10px 12px;">
          <div style="min-width:0;">
            <div style="font-size:9.5px;font-weight:700;text-transform:uppercase;color:#64748B;">Billed To Tenant</div>
            <div style="font-size:13.5px;font-weight:800;color:#0F172A;margin-top:2px;word-break:break-word;">${escapeHtml(bill.tenantName)}</div>
            <div style="font-size:11px;color:#475569;margin-top:2px;">Mobile: ${escapeHtml(bill.tenantMobile || '—')}</div>
            ${bill.tenantEmail ? `<div style="font-size:11px;color:#475569;word-break:break-all;">Email: ${escapeHtml(bill.tenantEmail)}</div>` : ''}
          </div>
          <div style="min-width:0;">
            <div style="font-size:9.5px;font-weight:700;text-transform:uppercase;color:#64748B;">Room, Bed &amp; Food Plan</div>
            <div style="font-size:13px;font-weight:700;color:#312E81;margin-top:2px;word-break:break-word;">Room ${escapeHtml(bill.roomNumber || '—')} • ${escapeHtml(bill.bedNumber || '—')}</div>
            <div style="font-size:11px;color:#475569;margin-top:2px;">Sharing Type: <strong>${escapeHtml(bill.sharingType || '—')}</strong></div>
            <div style="font-size:11px;color:#475569;">Food Preference: <strong>${escapeHtml(bill.foodPreference || 'Not Specified')}</strong></div>
          </div>
        </div>

        <div class="pg-bill-flow-item pg-bill-table-sec" style="margin-bottom:10px;">
          <table style="width:100%;border-collapse:collapse;font-size:12px;border:1px solid #E2E8F0;">
            <thead style="display:table-header-group;">
              <tr style="background:#EEF2FF;color:#312E81;">
                <th style="padding:7px 10px;text-align:left;">Charge Description</th>
                <th style="padding:7px 10px;text-align:right;white-space:nowrap;">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr style="page-break-inside:avoid;break-inside:avoid;">
                <td style="padding:6px 10px;border-bottom:1px solid #E2E8F0;word-break:break-word;">
                  Monthly PG Rent (${escapeHtml(monthReadable)}) — ${escapeHtml(bill.sharingType || '')} • ${escapeHtml(bill.foodPreference || '')}
                  ${bill.prorationDetails && Array.isArray(bill.prorationDetails.segments) ? `<div style="font-size:10px;color:#475569;margin-top:2px;">Pro-rata Split (${bill.prorationDetails.totalDaysInMonth}d): ${bill.prorationDetails.segments.map(s => `${escapeHtml(s.startDate)}..${escapeHtml(s.endDate)} (${s.days}d @ ${formatInr(s.monthlyRent)} = ${formatInr(s.proratedAmount)})`).join(' + ')}</div>` : ''}
                </td>
                <td style="padding:6px 10px;border-bottom:1px solid #E2E8F0;text-align:right;font-weight:700;white-space:nowrap;">${formatInr(bill.currentRent)}</td>
              </tr>
              ${transferAdjApplied > 0 ? `
                <tr style="page-break-inside:avoid;break-inside:avoid;">
                  <td style="padding:6px 10px;border-bottom:1px solid #E2E8F0;color:#B45309;font-weight:700;">Transfer Pro-Rata Rent Adjustment</td>
                  <td style="padding:6px 10px;border-bottom:1px solid #E2E8F0;text-align:right;font-weight:700;color:#B45309;white-space:nowrap;">+ ${formatInr(transferAdjApplied)}</td>
                </tr>
              ` : ''}
              <tr style="page-break-inside:avoid;break-inside:avoid;">
                <td style="padding:6px 10px;border-bottom:1px solid #E2E8F0;">Previous Unpaid Due (Carried Forward)</td>
                <td style="padding:6px 10px;border-bottom:1px solid #E2E8F0;text-align:right;font-weight:700;white-space:nowrap;color:${Number(bill.previousDue) > 0 ? '#D97706' : '#0F172A'};">${formatInr(bill.previousDue)}</td>
              </tr>
              ${creditApplied > 0 ? `
                <tr style="page-break-inside:avoid;break-inside:avoid;">
                  <td style="padding:6px 10px;border-bottom:1px solid #E2E8F0;color:#4338CA;font-weight:700;">Transfer Advance Credit Adjusted</td>
                  <td style="padding:6px 10px;border-bottom:1px solid #E2E8F0;text-align:right;font-weight:700;color:#4338CA;white-space:nowrap;">- ${formatInr(creditApplied)}</td>
                </tr>
              ` : ''}
              ${extraRowsHtml}
              <tr style="background:#F8FAFC;page-break-inside:avoid;break-inside:avoid;">
                <td style="padding:6px 10px;border-bottom:1px solid #E2E8F0;font-weight:800;">Total Payable</td>
                <td style="padding:6px 10px;border-bottom:1px solid #E2E8F0;text-align:right;font-weight:800;font-size:13px;white-space:nowrap;">${formatInr(computedTotalPayable)}</td>
              </tr>
              <tr style="page-break-inside:avoid;break-inside:avoid;">
                <td style="padding:6px 10px;border-bottom:1px solid #E2E8F0;color:#15803D;font-weight:700;">Total Paid</td>
                <td style="padding:6px 10px;border-bottom:1px solid #E2E8F0;text-align:right;font-weight:700;color:#15803D;white-space:nowrap;">- ${formatInr(paidTotal)}</td>
              </tr>
              <tr style="background:${remainingAmt > 0 ? '#FEF2F2' : '#ECFDF5'};page-break-inside:avoid;break-inside:avoid;">
                <td style="padding:8px 10px;font-weight:800;font-size:13px;color:#0F172A;">Remaining Balance Due</td>
                <td style="padding:8px 10px;text-align:right;font-weight:800;font-size:14.5px;white-space:nowrap;color:${remainingAmt > 0 ? '#DC2626' : '#15803D'};">${formatInr(remainingAmt)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pg-bill-flow-item pg-bill-table-sec" style="margin-bottom:8px;">
          <div class="pg-bill-sec-title" style="font-size:11.5px;font-weight:700;color:#1E293B;margin-bottom:4px;page-break-after:avoid;break-after:avoid;">Payment History (${payments.length})</div>
          <table style="width:100%;border-collapse:collapse;font-size:10.8px;border:1px solid #E2E8F0;">
            <thead style="display:table-header-group;">
              <tr style="background:#F8FAFC;color:#475569;">
                <th style="padding:5px 9px;text-align:left;border-bottom:1px solid #E2E8F0;white-space:nowrap;">Date</th>
                <th style="padding:5px 9px;text-align:left;border-bottom:1px solid #E2E8F0;white-space:nowrap;">Receipt No.</th>
                <th style="padding:5px 9px;text-align:left;border-bottom:1px solid #E2E8F0;white-space:nowrap;">Method</th>
                <th style="padding:5px 9px;text-align:left;border-bottom:1px solid #E2E8F0;">Reference / UTR</th>
                <th style="padding:5px 9px;text-align:right;border-bottom:1px solid #E2E8F0;white-space:nowrap;">Amount</th>
              </tr>
            </thead>
            <tbody>${paymentRowsHtml}</tbody>
          </table>
        </div>

        ${qrPaymentSectionHtml}
        ${notesSectionHtml}
      </div>
    `;
  }

  function buildPgPaymentReceiptPdfHtml(payment, bill, pg, settings) {
    const pgName = (pg && pg.name) || (bill && bill.pgName) || 'Rentora PG';
    const pgAddress = (pg && pg.address) || (settings && settings.address) || '';
    const ownerBusiness = (settings && settings.businessName) || pgName;
    const ownerPhone = (settings && settings.phone) || '';
    const txnDisplay = payment.paymentMethod === 'Cash'
      ? 'Not Required (Cash)'
      : (payment.transactionReference || '—');

    return `
      <div class="pg-pdf-doc" style="font-family:'Noto Sans Devanagari','Inter',Arial,sans-serif;color:#0F172A;padding:24px;background:#FFFFFF;max-width:720px;margin:0 auto;border:1px solid #E2E8F0;border-radius:12px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #059669;padding-bottom:16px;margin-bottom:18px;">
          <div>
            <div style="display:inline-block;background:#059669;color:#FFFFFF;font-size:11px;font-weight:800;padding:4px 10px;border-radius:999px;letter-spacing:0.05em;">RENTORA OFFICIAL PAYMENT RECEIPT</div>
            <div style="font-size:20px;font-weight:800;color:#064E3B;margin-top:8px;">${escapeHtml(pgName)}</div>
            <div style="font-size:12px;color:#475569;margin-top:3px;">${escapeHtml(pgAddress)}</div>
            <div style="font-size:12px;color:#475569;margin-top:2px;">${escapeHtml(ownerBusiness)}${ownerPhone ? ` • ${escapeHtml(ownerPhone)}` : ''}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#64748B;">Receipt Number</div>
            <div style="font-size:15px;font-weight:800;font-family:monospace;color:#0F172A;margin-top:2px;">${escapeHtml(payment.receiptNumber || payment.id || 'PGREC')}</div>
            <div style="font-size:12px;color:#475569;margin-top:4px;">Payment Date: <strong>${escapeHtml(payment.paymentDate || '—')}</strong></div>
            <div style="font-size:12px;color:#475569;">Bill Ref: <strong>${escapeHtml(payment.billNumber || (bill ? bill.billNumber : '—'))}</strong></div>
          </div>
        </div>

        <div style="background:#ECFDF5;border:1px solid #A7F3D0;border-radius:10px;padding:16px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
          <div>
            <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#047857;">Amount Received</div>
            <div style="font-size:26px;font-weight:800;color:#065F46;margin-top:2px;">${formatInr(payment.amount)}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#475569;">Remaining Balance After Payment</div>
            <div style="font-size:18px;font-weight:800;color:#0F172A;margin-top:2px;">${formatInr(payment.remainingBalanceAfterPayment ?? (bill ? bill.remainingAmount : 0))}</div>
          </div>
        </div>

        <table style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid #E2E8F0;margin-bottom:16px;">
          <tbody>
            <tr>
              <td style="padding:9px 12px;background:#F8FAFC;border-bottom:1px solid #E2E8F0;font-weight:700;width:42%;">Tenant Name</td>
              <td style="padding:9px 12px;border-bottom:1px solid #E2E8F0;">${escapeHtml(payment.tenantName || (bill ? bill.tenantName : '—'))}</td>
            </tr>
            <tr>
              <td style="padding:9px 12px;background:#F8FAFC;border-bottom:1px solid #E2E8F0;font-weight:700;">Room &amp; Bed</td>
              <td style="padding:9px 12px;border-bottom:1px solid #E2E8F0;">Room ${escapeHtml(payment.roomNumber || (bill ? bill.roomNumber : '—'))} • ${escapeHtml(payment.bedNumber || (bill ? bill.bedNumber : '—'))} (${escapeHtml(payment.sharingType || (bill ? bill.sharingType : '—'))} • ${escapeHtml(payment.foodPreference || (bill ? bill.foodPreference : '—'))})</td>
            </tr>
            <tr>
              <td style="padding:9px 12px;background:#F8FAFC;border-bottom:1px solid #E2E8F0;font-weight:700;">Billing Period</td>
              <td style="padding:9px 12px;border-bottom:1px solid #E2E8F0;">${escapeHtml(formatBillingMonthReadable(payment.billingPeriod || (bill ? bill.billingMonth : '')))}</td>
            </tr>
            <tr>
              <td style="padding:9px 12px;background:#F8FAFC;border-bottom:1px solid #E2E8F0;font-weight:700;">Payment Method</td>
              <td style="padding:9px 12px;border-bottom:1px solid #E2E8F0;font-weight:700;">${escapeHtml(payment.paymentMethod || '—')}</td>
            </tr>
            <tr>
              <td style="padding:9px 12px;background:#F8FAFC;border-bottom:1px solid #E2E8F0;font-weight:700;">Transaction Reference / UTR</td>
              <td style="padding:9px 12px;border-bottom:1px solid #E2E8F0;font-family:monospace;">${escapeHtml(txnDisplay)}</td>
            </tr>
            <tr>
              <td style="padding:9px 12px;background:#F8FAFC;font-weight:700;">Notes</td>
              <td style="padding:9px 12px;">${escapeHtml(payment.notes || 'Monthly PG rent receipt')}</td>
            </tr>
          </tbody>
        </table>

        <div style="font-size:11px;color:#64748B;border-top:1px dashed #CBD5E1;padding-top:10px;text-align:center;">
          Thank you for your payment • Rentora PG Management • Generated on demand
        </div>
      </div>
    `;
  }

  function paginateBillFlowDomForPdf(rootEl, maxPagePx) {
    if (!rootEl || typeof document === 'undefined') return rootEl;
    const budget = maxPagePx || 990;
    const totalH = Math.ceil(rootEl.getBoundingClientRect().height || 0);
    // Single-page fit: if the full bordered bill already fits comfortably on one A4 page, keep it intact!
    if (totalH > 0 && totalH <= budget) return rootEl;

    const items = Array.from(rootEl.querySelectorAll(':scope > .pg-bill-flow-item'));
    if (items.length === 0) return rootEl;

    const styleNode = rootEl.querySelector('style');
    const pages = [];
    let curPage = document.createElement('div');
    curPage.className = 'pg-bill-pdf-page';
    curPage.style.cssText = 'width:720px;padding:12px 16px;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:10px;box-sizing:border-box;';
    let usedPx = 26;

    const startNewPage = () => {
      if (curPage.children.length > 0) {
        curPage.style.pageBreakAfter = 'always';
        curPage.style.breakAfter = 'page';
        pages.push(curPage);
      }
      curPage = document.createElement('div');
      curPage.className = 'pg-bill-pdf-page';
      curPage.style.cssText = 'width:720px;padding:12px 16px;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:10px;box-sizing:border-box;';
      usedPx = 26;
    };

    const measureH = (el) => {
      const rect = el.getBoundingClientRect();
      const cs = window.getComputedStyle ? window.getComputedStyle(el) : null;
      const mt = cs ? (parseFloat(cs.marginTop) || 0) : 0;
      const mb = cs ? (parseFloat(cs.marginBottom) || 0) : 10;
      return Math.ceil((rect.height || 0) + mt + mb);
    };

    items.forEach(item => {
      const rem = budget - usedPx;
      const fullH = measureH(item);

      if (!item.classList.contains('pg-bill-table-sec')) {
        if (fullH > rem && curPage.children.length > 0) {
          startNewPage();
        }
        curPage.appendChild(item);
        usedPx += fullH;
        return;
      }

      if (fullH <= rem) {
        curPage.appendChild(item);
        usedPx += fullH;
        return;
      }

      const headingEl = item.querySelector('.pg-bill-sec-title');
      const tableEl = item.querySelector('table');
      const theadEl = tableEl ? tableEl.querySelector('thead') : null;
      const rows = tableEl ? Array.from(tableEl.querySelectorAll('tbody > tr')) : [];
      const headH = headingEl ? measureH(headingEl) : 0;
      const theadH = theadEl ? Math.ceil(theadEl.getBoundingClientRect().height || 0) : 0;
      const rowHeights = rows.map(r => Math.ceil(r.getBoundingClientRect().height || 24));

      const minStartH = headH + theadH + (rowHeights[0] || 24) + 12;
      if (minStartH > rem && curPage.children.length > 0) {
        startNewPage();
      }

      let rIdx = 0;
      let isFirstChunk = true;
      while (rIdx < rows.length || isFirstChunk) {
        const avail = budget - usedPx;
        const chromeH = (headingEl ? headH : 0) + theadH + 14;
        let fitCount = 0;
        let acc = chromeH;

        while (rIdx + fitCount < rows.length) {
          const nextRowH = rowHeights[rIdx + fitCount];
          if (acc + nextRowH <= avail) {
            acc += nextRowH;
            fitCount += 1;
          } else {
            break;
          }
        }

        if (fitCount === 0 && curPage.children.length > 0) {
          startNewPage();
          continue;
        }
        if (fitCount === 0 && rows.length > 0) {
          fitCount = 1;
          acc += rowHeights[rIdx];
        }

        const chunkWrap = document.createElement('div');
        chunkWrap.className = 'pg-bill-flow-item pg-bill-table-sec';
        chunkWrap.style.marginBottom = '10px';
        if (headingEl) {
          const hClone = headingEl.cloneNode(true);
          if (!isFirstChunk) hClone.textContent = `${headingEl.textContent} (Continued)`;
          chunkWrap.appendChild(hClone);
        }
        const tblClone = document.createElement('table');
        tblClone.style.cssText = tableEl.style.cssText;
        if (theadEl) tblClone.appendChild(theadEl.cloneNode(true));
        const tbClone = document.createElement('tbody');
        for (let k = 0; k < fitCount; k++) {
          tbClone.appendChild(rows[rIdx + k]);
        }
        tblClone.appendChild(tbClone);
        chunkWrap.appendChild(tblClone);
        curPage.appendChild(chunkWrap);
        usedPx += acc;
        rIdx += fitCount;
        isFirstChunk = false;

        if (rIdx < rows.length) {
          startNewPage();
        } else {
          break;
        }
      }
    });

    if (curPage.children.length > 0) pages.push(curPage);
    rootEl.innerHTML = '';
    rootEl.style.border = 'none';
    rootEl.style.padding = '0';
    rootEl.style.borderRadius = '0';
    if (styleNode) rootEl.appendChild(styleNode);
    pages.forEach(p => rootEl.appendChild(p));
    return rootEl;
  }

  async function renderAndDownloadHtmlAsPdf(html, filename, fallbackTitle) {
    if (typeof window.html2pdf !== 'undefined') {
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
        // Inline external QR / image assets as Base64 data URLs (matching Landlord pdfService) so html2canvas never drops or taints them
        const imgs = Array.from(container.querySelectorAll('img'));
        await Promise.all(imgs.map(async (img) => {
          const src = img.getAttribute('data-qr-url') || img.getAttribute('src') || '';
          if (src && /^https?:\/\//i.test(src) && typeof fetch === 'function') {
            try {
              const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
              const tId = ctrl ? setTimeout(() => ctrl.abort(), 5000) : null;
              const resp = await fetch(src, { mode: 'cors', signal: ctrl ? ctrl.signal : undefined });
              if (tId) clearTimeout(tId);
              if (resp.ok) {
                const blob = await resp.blob();
                const dataUri = await new Promise(resolve => {
                  const fr = new FileReader();
                  fr.onloadend = () => resolve(fr.result || null);
                  fr.onerror = () => resolve(null);
                  fr.readAsDataURL(blob);
                });
                if (dataUri) img.src = dataUri;
              }
            } catch (_) {}
          }
          if (!(img.complete && img.naturalWidth > 0)) {
            await new Promise(resolve => {
              img.addEventListener('load', resolve, { once: true });
              img.addEventListener('error', resolve, { once: true });
              setTimeout(resolve, 3000);
            });
          }
        }));
        if (document.fonts && document.fonts.ready) {
          try { await document.fonts.ready; } catch (_) {}
        }
        await new Promise(r => setTimeout(r, 120));
        const rootEl = container.firstElementChild;
        rootEl.style.margin = '0';
        rootEl.style.width = '720px';
        rootEl.style.maxWidth = '720px';

        paginateBillFlowDomForPdf(rootEl, 990);

        const worker = window.html2pdf().set({
          margin: [7, 7, 11, 7],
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
        const docLabel = rootEl.getAttribute('data-doc-label') || fallbackTitle || 'PG Document';
        const genDate = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
        for (let i = 1; i <= pageCount; i++) {
          pdf.setPage(i);
          pdf.setDrawColor(203, 213, 225);
          pdf.setLineWidth(0.25);
          pdf.line(7, pageHeight - 9, pageWidth - 7, pageHeight - 9);
          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(7.6);
          pdf.setTextColor(100, 116, 139);
          pdf.text(`Rentora PG Management • ${docLabel}`, 7, pageHeight - 5);
          pdf.setFont('helvetica', 'bold');
          pdf.setTextColor(51, 65, 85);
          pdf.text(`Generated ${genDate}  •  Page ${i} of ${pageCount}`, pageWidth - 7, pageHeight - 5, { align: 'right' });
        }
        pdf.save(filename);

        if (typeof window.showRentoraToast === 'function') {
          window.showRentoraToast(`Downloaded ${filename}`, 'success');
        }
      } finally {
        container.remove();
      }
    } else {
      const win = window.open('', '_blank');
      if (win) {
        win.document.write(`<!DOCTYPE html><html><head><title>${escapeHtml(fallbackTitle)}</title></head><body>${html}</body></html>`);
        win.document.close();
        win.print();
      }
    }
  }

  async function downloadPgBillPdf(billId) {
    const svc = window.RentoraPGService;
    if (!svc) return;
    const allDecorated = svc.decorateAllPgBills(svc.state.pgBills || []);
    const bill = allDecorated.find(b => b.id === billId);
    if (!bill) {
      if (typeof window.showRentoraToast === 'function') window.showRentoraToast('Bill not found.', 'error');
      return;
    }
    const pg = (svc.state.pgProperties || []).find(p => p.id === bill.pgId);
    const payments = svc.getPgBillPayments(bill.id);
    const html = buildPgMonthlyBillPdfHtml(bill, pg, svc.state.pgSettings, payments);
    const safeTenant = String(bill.tenantName || 'Tenant').replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `Rentora_PG_Bill_${safeTenant}_${bill.billNumber || bill.billingMonth}.pdf`;
    await renderAndDownloadHtmlAsPdf(html, filename, `PG Bill ${bill.billNumber}`);
  }

  async function downloadPgReceiptPdf(paymentId) {
    const svc = window.RentoraPGService;
    if (!svc) return;
    const payment = (svc.state.pgPayments || []).find(p => p.id === paymentId);
    if (!payment) {
      if (typeof window.showRentoraToast === 'function') window.showRentoraToast('Payment record not found.', 'error');
      return;
    }
    const bill = svc.decorateAllPgBills(svc.state.pgBills || []).find(b => b.id === payment.pgBillId);
    const pg = (svc.state.pgProperties || []).find(p => p.id === payment.pgId);
    const html = buildPgPaymentReceiptPdfHtml(payment, bill, pg, svc.state.pgSettings);
    const safeRec = String(payment.receiptNumber || payment.id).replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `Rentora_PG_Receipt_${safeRec}.pdf`;
    await renderAndDownloadHtmlAsPdf(html, filename, `Receipt ${safeRec}`);
  }

  window.RentoraPGBillingPDF = {
    buildPgSummaryPdfHtml,
    downloadPgSummaryPdf,
    buildPgMonthlyBillPdfHtml,
    buildPgPaymentReceiptPdfHtml,
    downloadPgBillPdf,
    downloadPgReceiptPdf
  };
})();
