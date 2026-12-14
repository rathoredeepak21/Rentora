import assert from 'assert';
import {
  mapPgBillToBill,
  mapPgPaymentToPaymentSubmission,
  mapPgTenantToProperty,
  mapPgTenantToTenantDetails,
  mapPgTenantToUnit,
  mergeBillsSorted,
  mergePaymentsSorted,
  normalizePgPaymentMethod,
} from '../utils/pgTenantAdapter';

// 1. Tenant Mapping
const pgTenantRaw = {
  ownerId: 'owner_1',
  pgId: 'pg_1',
  pgName: 'Rathore PG',
  roomId: 'room_101',
  roomNumber: '101',
  floor: '1st Floor',
  bedId: 'bed_1',
  bedNumber: '1',
  name: 'Amit Sharma',
  mobile: '9876543210',
  mobileNumber: '9876543210',
  email: 'amit@gmail.com',
  sharingType: 'Double Sharing',
  foodPreference: 'With Food',
  applicableMonthlyRent: 8500,
  monthlyRent: 8500,
  electricityBillType: 'fixed',
  electricityFixedAmount: 500,
  advanceDueAmount: 8500,
  advancePaidAmount: 8500,
  securityDepositAmount: 10000,
  securityDepositPaidAmount: 10000,
  moveInDate: '2026-12-01',
  tenantAuthUid: 'uid_amit',
  status: 'active',
};

const mappedTenant = mapPgTenantToTenantDetails('pgt_1', pgTenantRaw);
assert.strictEqual(mappedTenant.id, 'pgt_1');
assert.strictEqual(mappedTenant.isPgTenant, true);
assert.strictEqual(mappedTenant.pgName, 'Rathore PG');
assert.strictEqual(mappedTenant.roomNumber, '101');
assert.strictEqual(mappedTenant.bedNumber, '1');
assert.strictEqual(mappedTenant.sharingType, 'Double Sharing');
assert.strictEqual(mappedTenant.foodPreference, 'With Food');
assert.strictEqual(mappedTenant.applicableMonthlyRent, 8500);
assert.strictEqual(mappedTenant.electricityBillType, 'fixed');
assert.strictEqual(mappedTenant.electricityFixedAmount, 500);
assert.strictEqual(mappedTenant.advancePaidAmount, 8500);
assert.strictEqual(mappedTenant.securityDepositPaidAmount, 10000);
assert.strictEqual(mappedTenant.status, 'active');

const mappedProp = mapPgTenantToProperty(pgTenantRaw);
assert.strictEqual(mappedProp.id, 'pg_1');
assert.strictEqual(mappedProp.name, 'Rathore PG');
assert.strictEqual(mappedProp.type, 'PG');

const mappedUnit = mapPgTenantToUnit(pgTenantRaw);
assert.strictEqual(mappedUnit.id, 'room_101');
assert.strictEqual(mappedUnit.unitNumber, '101 • Bed 1');
assert.strictEqual(mappedUnit.floor, '1st Floor');

// 2. PG Bill Mapping (including previousDue, transferAdjustmentApplied, advanceCreditApplied)
const pgBillRaw = {
  ownerId: 'owner_1',
  pgId: 'pg_1',
  pgName: 'Rathore PG',
  roomId: 'room_101',
  roomNumber: '101',
  bedNumber: '1',
  pgTenantId: 'pgt_1',
  tenantAuthUid: 'uid_amit',
  billNumber: 'PGB-202612-0001',
  billingMonth: '2026-12',
  dueDate: '2026-12-10',
  currentRent: 8500,
  transferAdjustmentApplied: 500,
  previousDue: 1000,
  advanceCreditApplied: 2000,
  totalPayable: 8000, // 8500 + 500 + 1000 - 2000
  paidAmount: 3000,
  remainingAmount: 5000,
  paymentStatus: 'partial',
  sharingType: 'Double Sharing',
  foodPreference: 'With Food',
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-05T10:00:00Z',
};

const mappedBill = mapPgBillToBill('pgbill_pg_1_pgt_1_2026-12', pgBillRaw);
assert.strictEqual(mappedBill.isPgBill, true);
assert.strictEqual(mappedBill.tenantId, 'pgt_1');
assert.strictEqual(mappedBill.tenantAuthUid, 'uid_amit');
assert.strictEqual(mappedBill.totalAmount, 8000);
assert.strictEqual(mappedBill.previousDue, 1000);
assert.strictEqual(mappedBill.subtotal + mappedBill.previousDue, mappedBill.totalAmount);
assert.strictEqual(mappedBill.paidAmount, 3000);
assert.strictEqual(mappedBill.remainingAmount, 5000);
assert.strictEqual(mappedBill.paymentStatus, 'partial');
assert.strictEqual(mappedBill.foodPreference, 'With Food');

// 3. PG Payment Mapping & Normalization
assert.strictEqual(normalizePgPaymentMethod('UPI'), 'upi');
assert.strictEqual(normalizePgPaymentMethod('Bank Transfer'), 'bank_transfer');
assert.strictEqual(normalizePgPaymentMethod('Cash'), 'cash');

const pgPaymentRaw = {
  ownerId: 'owner_1',
  pgId: 'pg_1',
  pgTenantId: 'pgt_1',
  tenantAuthUid: 'uid_amit',
  pgBillId: 'pgbill_pg_1_pgt_1_2026-12',
  billNumber: 'PGB-202612-0001',
  receiptNumber: 'PGR-202612-0001',
  paymentCategory: 'monthly_rent',
  billingPeriod: '2026-12',
  amount: 3000,
  paymentDate: '2026-12-05',
  paymentMethod: 'UPI',
  transactionReference: 'UTR123456789',
  createdAt: '2026-12-05T10:00:00Z',
};

const mappedPayment = mapPgPaymentToPaymentSubmission('pgpay_1', pgPaymentRaw);
assert.strictEqual(mappedPayment.isPgPayment, true);
assert.strictEqual(mappedPayment.billId, 'pgbill_pg_1_pgt_1_2026-12');
assert.strictEqual(mappedPayment.tenantId, 'pgt_1');
assert.strictEqual(mappedPayment.paymentMethod, 'upi');
assert.strictEqual(mappedPayment.transactionId, 'UTR123456789');
assert.strictEqual(mappedPayment.status, 'approved');

// 4. Merging Property & PG Bills / Payments (newest first, deduplicated)
const mergedBills = mergeBillsSorted(
  [{ ...mappedBill, id: 'bill_prop_1', isPgBill: false, billingMonth: '2026-11' }],
  [mappedBill]
);
assert.strictEqual(mergedBills.length, 2);
assert.strictEqual(mergedBills[0].billingMonth, '2026-12');
assert.strictEqual(mergedBills[1].billingMonth, '2026-11');

const mergedPayments = mergePaymentsSorted(
  [
    { ...mappedPayment, id: 'pay_prop_1', isPgPayment: false, submittedAt: '2026-11-05' },
    { ...mappedPayment, id: 'sub_approved_1', isPgPayment: false, status: 'approved', submittedAt: '2026-12-05' },
    { ...mappedPayment, id: 'sub_rejected_1', isPgPayment: false, status: 'rejected', rejectionReason: 'UTR mismatch', submittedAt: '2026-12-04' }
  ],
  [{ ...mappedPayment, sourcePaymentSubmissionId: 'sub_approved_1' }]
);
assert.strictEqual(mergedPayments.length, 3);
assert.strictEqual(mergedPayments[0].id, 'pgpay_1');
assert.strictEqual(mergedPayments[1].id, 'sub_rejected_1');
assert.strictEqual(mergedPayments[1].rejectionReason, 'UTR mismatch');
assert.strictEqual(mergedPayments[2].id, 'pay_prop_1');

console.log('ALL PG TENANT ADAPTER TESTS PASSED (4/4)');
