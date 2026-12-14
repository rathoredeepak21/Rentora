import {
  Bill,
  PaymentMethod,
  PaymentStatus,
  PaymentSubmission,
  Property,
  TenantDetails,
  Unit,
} from '../types';

function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function normalizePgPaymentMethod(method: unknown): PaymentMethod {
  const raw = String(method || '').trim().toLowerCase();
  if (raw === 'upi') return 'upi';
  if (raw === 'cash') return 'cash';
  if (raw === 'bank_transfer' || raw === 'bank transfer' || raw === 'bank') {
    return 'bank_transfer';
  }
  return 'other';
}

export function mapPgTenantToTenantDetails(id: string, raw: Record<string, any>): TenantDetails {
  const monthlyRent = toNumber(raw.applicableMonthlyRent ?? raw.monthlyRent, 0);
  const advancePaid = toNumber(raw.advancePaidAmount ?? raw.advanceAmount, 0);
  const status = raw.status === 'vacated' ? 'vacated' : 'active';

  return {
    id,
    isPgTenant: true,
    name: String(raw.name || 'PG Tenant'),
    mobile: String(raw.mobile || raw.mobileNumber || ''),
    mobileNumber: String(raw.mobileNumber || raw.mobile || ''),
    email: raw.email ? String(raw.email) : undefined,
    gender: raw.gender ? String(raw.gender) : undefined,
    currentAddress: raw.currentAddress ? String(raw.currentAddress) : undefined,
    emergencyContact: raw.emergencyContact ? String(raw.emergencyContact) : undefined,
    ownerId: String(raw.ownerId || ''),
    propertyId: String(raw.pgId || raw.propertyId || ''),
    unitId: String(raw.roomId || raw.unitId || ''),
    pgId: raw.pgId ? String(raw.pgId) : undefined,
    pgName: raw.pgName ? String(raw.pgName) : undefined,
    roomId: raw.roomId ? String(raw.roomId) : undefined,
    roomNumber: raw.roomNumber !== undefined && raw.roomNumber !== null ? String(raw.roomNumber) : undefined,
    floor: raw.floor ? String(raw.floor) : undefined,
    bedId: raw.bedId ? String(raw.bedId) : undefined,
    bedNumber: raw.bedNumber !== undefined && raw.bedNumber !== null ? String(raw.bedNumber) : undefined,
    sharingType: raw.sharingType ? String(raw.sharingType) : undefined,
    foodPreference: raw.foodPreference ? String(raw.foodPreference) : undefined,
    tenantAuthUid: raw.tenantAuthUid || undefined,
    loginStatus: raw.loginStatus || 'active',
    isFirstLogin: Boolean(raw.isFirstLogin),
    status,
    monthlyRent,
    applicableMonthlyRent: monthlyRent,
    advanceAmount: advancePaid,
    advancePeriod: raw.advancePeriod ? String(raw.advancePeriod) : undefined,
    advanceDueAmount: toNumber(raw.advanceDueAmount, 0),
    advancePaidAmount: advancePaid,
    advanceRemainingAmount: toNumber(raw.advanceRemainingAmount, 0),
    securityDepositAmount: toNumber(raw.securityDepositAmount, 0),
    securityDepositPaidAmount: toNumber(raw.securityDepositPaidAmount, 0),
    securityDepositRemainingAmount: toNumber(raw.securityDepositRemainingAmount, 0),
    moveInDate: raw.moveInDate || raw.allocationDate || undefined,
    allocationDate: raw.allocationDate || raw.moveInDate || undefined,
    moveOutDate: raw.vacatedDate || raw.moveOutDate || undefined,
    occupation: raw.occupation ? String(raw.occupation) : undefined,
    totalMembers: toNumber(raw.totalMembers, 1),
    idProofType: raw.idProofType ? String(raw.idProofType) : undefined,
    electricityBillType: raw.electricityBillType || undefined,
    electricityFixedAmount:
      raw.electricityFixedAmount !== undefined && raw.electricityFixedAmount !== null
        ? toNumber(raw.electricityFixedAmount)
        : undefined,
    electricityRatePerUnit:
      raw.electricityRatePerUnit !== undefined && raw.electricityRatePerUnit !== null
        ? toNumber(raw.electricityRatePerUnit)
        : undefined,
    initialMeterReading:
      raw.initialMeterReading !== undefined && raw.initialMeterReading !== null
        ? toNumber(raw.initialMeterReading)
        : undefined,
    electricityPlan: raw.electricityPlan ? String(raw.electricityPlan) : undefined,
  };
}

export function mapPgTenantToProperty(raw: Record<string, any>, fallbackId = ''): Property {
  return {
    id: String(raw.pgId || fallbackId || ''),
    ownerId: String(raw.ownerId || ''),
    name: String(raw.pgName || 'PG Property'),
    type: 'PG',
    address: String(raw.pgAddress || raw.address || ''),
  };
}

export function mapPgTenantToUnit(raw: Record<string, any>): Unit {
  const roomNum = raw.roomNumber !== undefined && raw.roomNumber !== null ? String(raw.roomNumber) : '';
  const bedNum = raw.bedNumber !== undefined && raw.bedNumber !== null ? String(raw.bedNumber) : '';
  const unitLabel = roomNum && bedNum ? `${roomNum} • Bed ${bedNum}` : roomNum || bedNum || 'Bed';

  return {
    id: String(raw.roomId || raw.bedId || ''),
    ownerId: String(raw.ownerId || ''),
    propertyId: String(raw.pgId || ''),
    unitNumber: unitLabel,
    floor: raw.floor ? String(raw.floor) : undefined,
    status: raw.status || 'active',
    bedNumber: bedNum || undefined,
    sharingType: raw.sharingType ? String(raw.sharingType) : undefined,
  };
}

export function mapPgBillToBill(id: string, raw: Record<string, any>): Bill {
  const currentRent = toNumber(raw.currentRent ?? raw.applicableMonthlyRent, 0);
  const transferAdjustmentApplied = toNumber(raw.transferAdjustmentApplied, 0);
  const advanceCreditApplied = toNumber(raw.advanceCreditApplied, 0);
  const previousDue = Math.max(0, toNumber(raw.previousDue, 0));
  const totalPayable = Math.max(
    0,
    toNumber(raw.totalPayable, currentRent + transferAdjustmentApplied + previousDue - advanceCreditApplied)
  );
  const paidAmount = Math.max(0, toNumber(raw.paidAmount, 0));
  const remainingAmount = Math.max(
    0,
    raw.remainingAmount !== undefined && raw.remainingAmount !== null
      ? toNumber(raw.remainingAmount, 0)
      : totalPayable - paidAmount
  );

  let paymentStatus: PaymentStatus = 'unpaid';
  if (raw.paymentStatus === 'paid' || remainingAmount <= 0) {
    paymentStatus = 'paid';
  } else if (raw.paymentStatus === 'partial' || paidAmount > 0) {
    paymentStatus = 'partial';
  }

  // Keep subtotal + previousDue === totalAmount so shared Bill components render consistently
  const subtotal = Math.max(0, totalPayable - previousDue);

  const noteParts: string[] = [];
  if (raw.pgName) noteParts.push(String(raw.pgName));
  if (raw.roomNumber) {
    noteParts.push(
      raw.bedNumber ? `Room ${raw.roomNumber} • Bed ${raw.bedNumber}` : `Room ${raw.roomNumber}`
    );
  }
  if (raw.sharingType) noteParts.push(String(raw.sharingType));
  if (raw.foodPreference) noteParts.push(String(raw.foodPreference));
  if (advanceCreditApplied > 0) {
    noteParts.push(`Advance Credit Applied: ₹${advanceCreditApplied.toLocaleString('en-IN')}`);
  }
  if (raw.notes) noteParts.push(String(raw.notes));

  return {
    id,
    isPgBill: true,
    ownerId: String(raw.ownerId || ''),
    tenantId: String(raw.pgTenantId || raw.tenantId || ''),
    tenantAuthUid: raw.tenantAuthUid ?? null,
    propertyId: String(raw.pgId || ''),
    unitId: String(raw.roomId || ''),
    pgId: raw.pgId ? String(raw.pgId) : undefined,
    pgName: raw.pgName ? String(raw.pgName) : undefined,
    roomNumber: raw.roomNumber !== undefined && raw.roomNumber !== null ? String(raw.roomNumber) : undefined,
    bedNumber: raw.bedNumber !== undefined && raw.bedNumber !== null ? String(raw.bedNumber) : undefined,
    sharingType: raw.sharingType ? String(raw.sharingType) : undefined,
    foodPreference: raw.foodPreference ? String(raw.foodPreference) : undefined,
    transferAdjustmentApplied,
    advanceCreditApplied,
    billNumber: String(raw.billNumber || id),
    billingMonth: String(raw.billingMonth || ''),
    previousMeterReading: 0,
    currentMeterReading: 0,
    electricityUnits: 0,
    electricityRate: 0,
    rent: currentRent,
    electricityCharge: toNumber(raw.electricityCharge, 0),
    waterCharge: toNumber(raw.waterCharge, 0),
    parkingCharge: 0,
    maintenanceCharge: 0,
    otherCharges: transferAdjustmentApplied,
    previousDue,
    subtotal,
    totalAmount: totalPayable,
    dueDate: String(raw.dueDate || ''),
    paidAmount,
    remainingAmount,
    paymentStatus,
    notes: noteParts.join(' • ') || undefined,
    createdAt: String(raw.createdAt || raw.billDate || ''),
    updatedAt: String(raw.updatedAt || raw.createdAt || ''),
  };
}

export function mapPgPaymentToPaymentSubmission(
  id: string,
  raw: Record<string, any>
): PaymentSubmission {
  const amount = toNumber(raw.amount, 0);
  const paymentDate = String(raw.paymentDate || raw.createdAt || '');
  const ref = String(raw.transactionReference || raw.receiptNumber || '').trim();

  return {
    id,
    isPgPayment: true,
    ownerId: String(raw.ownerId || ''),
    billId: String(raw.pgBillId || ''),
    pgBillId: raw.pgBillId ? String(raw.pgBillId) : undefined,
    tenantId: String(raw.pgTenantId || raw.tenantId || ''),
    pgTenantId: raw.pgTenantId ? String(raw.pgTenantId) : undefined,
    tenantAuthUid: raw.tenantAuthUid ?? null,
    propertyId: String(raw.pgId || ''),
    unitId: String(raw.roomId || ''),
    pgId: raw.pgId ? String(raw.pgId) : undefined,
    billNumber: raw.billNumber ? String(raw.billNumber) : undefined,
    receiptNumber: raw.receiptNumber ? String(raw.receiptNumber) : undefined,
    paymentCategory: raw.paymentCategory ? String(raw.paymentCategory) : 'monthly_rent',
    billingPeriod: raw.billingPeriod ? String(raw.billingPeriod) : undefined,
    sharingType: raw.sharingType ? String(raw.sharingType) : undefined,
    foodPreference: raw.foodPreference ? String(raw.foodPreference) : undefined,
    amount,
    amountPaid: amount,
    paymentDate,
    paymentMethod: normalizePgPaymentMethod(raw.paymentMethod),
    transactionId: ref || undefined,
    transactionReference: raw.transactionReference ? String(raw.transactionReference) : undefined,
    sourcePaymentSubmissionId: raw.sourcePaymentSubmissionId ? String(raw.sourcePaymentSubmissionId) : undefined,
    notes: raw.notes ? String(raw.notes) : undefined,
    status: 'approved',
    submittedAt: paymentDate || String(raw.createdAt || ''),
    verifiedAt: String(raw.createdAt || paymentDate || ''),
    createdAt: String(raw.createdAt || paymentDate || ''),
  };
}

export function mergeBillsSorted(propertyBills: Bill[], pgBills: Bill[]): Bill[] {
  const byId = new Map<string, Bill>();
  for (const b of propertyBills) {
    if (b.id) byId.set(b.id, b);
  }
  for (const b of pgBills) {
    if (b.id) byId.set(b.id, b);
  }
  return Array.from(byId.values()).sort((a, b) => {
    const monthA = a.billingMonth || '';
    const monthB = b.billingMonth || '';
    if (monthB !== monthA) return monthB.localeCompare(monthA);
    return (b.createdAt || '').localeCompare(a.createdAt || '');
  });
}

export function mergePaymentsSorted(
  propertyPayments: PaymentSubmission[],
  pgPayments: PaymentSubmission[]
): PaymentSubmission[] {
  const supersededIds = new Set<string>();
  for (const p of pgPayments) {
    if (p.sourcePaymentSubmissionId) {
      supersededIds.add(p.sourcePaymentSubmissionId);
    }
  }

  const byId = new Map<string, PaymentSubmission>();
  for (const p of propertyPayments) {
    if (p.id && !supersededIds.has(p.id)) byId.set(p.id, p);
  }
  for (const p of pgPayments) {
    if (p.id) byId.set(p.id, p);
  }
  return Array.from(byId.values()).sort((a, b) => {
    const timeA = a.submittedAt || a.paymentDate || a.createdAt || '';
    const timeB = b.submittedAt || b.paymentDate || b.createdAt || '';
    return timeB.localeCompare(timeA);
  });
}
