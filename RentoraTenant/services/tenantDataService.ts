import { 
  collection, 
  doc, 
  getDoc, 
  getDocs,
  addDoc, 
  updateDoc,
  onSnapshot, 
  query, 
  where, 
  limit,
  Unsubscribe 
} from 'firebase/firestore';
import { db, auth } from '../firebase/config';
import { 
  Bill, 
  Property, 
  Unit, 
  TenantDetails, 
  BillSettings, 
  PaymentSubmission, 
  NotificationPreferences,
  TenantDocument 
} from '../types';
import { calculateBillAllocation, decorateTenantBills } from '../utils/billingAllocation';
import {
  mapPgBillToBill,
  mapPgPaymentToPaymentSubmission,
  mapPgTenantToProperty,
  mapPgTenantToTenantDetails,
  mapPgTenantToUnit,
  mergeBillsSorted,
  mergePaymentsSorted,
} from '../utils/pgTenantAdapter';
import { notificationService } from './notificationService';

async function fetchPgTenantDocForCurrentUser(
  tenantId?: string,
  pgId?: string,
  roomId?: string
): Promise<{ id: string; data: Record<string, any> } | null> {
  if (tenantId) {
    try {
      const directSnap = await getDoc(doc(db, 'pg_tenants', tenantId));
      if (directSnap.exists()) {
        return { id: directSnap.id, data: directSnap.data() as Record<string, any> };
      }
    } catch {
      // Fallback to tenantAuthUid query below
    }
  }

  const uid = auth.currentUser?.uid;
  if (!uid) return null;

  try {
    const snap = await getDocs(
      query(collection(db, 'pg_tenants'), where('tenantAuthUid', '==', uid), limit(10))
    );
    if (snap.empty) return null;

    const docs = snap.docs.map((d) => ({ id: d.id, data: d.data() as Record<string, any> }));
    const match =
      (tenantId && docs.find((d) => d.id === tenantId)) ||
      (pgId && docs.find((d) => d.data.pgId === pgId && (d.data.status || 'active') === 'active')) ||
      (roomId && docs.find((d) => d.data.roomId === roomId && (d.data.status || 'active') === 'active')) ||
      docs.find((d) => (d.data.status || 'active') === 'active') ||
      docs[0];

    return match || null;
  } catch (err) {
    console.warn('PG tenant lookup failed:', err);
    return null;
  }
}

export const tenantDataService = {
  /**
   * Subscribes to real-time bills for the authenticated tenant with chronological payment allocation
   */
  subscribeTenantBills(
    tenantId: string,
    onUpdate: (bills: Bill[]) => void,
    onError?: (error: any) => void
  ): Unsubscribe {
    const uid = auth.currentUser?.uid || null;
    if (!tenantId && !uid) {
      onUpdate([]);
      return () => {};
    }

    let latestBills: Bill[] = [];
    let latestPayments: PaymentSubmission[] = [];
    let latestPgBills: Bill[] = [];
    let hasBillsSnapshot = !tenantId;
    let hasPgBillsSnapshot = !uid;
    let propBillsErrored = false;

    const emitDecorated = () => {
      if (!hasBillsSnapshot && !hasPgBillsSnapshot) return;
      const decorated = tenantId ? decorateTenantBills(latestBills, latestPayments) : [];
      onUpdate(mergeBillsSorted(decorated, latestPgBills));
    };

    let unsubBills: Unsubscribe = () => {};
    let unsubPayments: Unsubscribe = () => {};
    let unsubPgBills: Unsubscribe = () => {};

    if (tenantId) {
      const billsQuery = query(
        collection(db, 'bills'),
        where('tenantId', '==', tenantId),
        limit(50)
      );

      const paymentsQuery = query(
        collection(db, 'payments'),
        where('tenantId', '==', tenantId),
        limit(50)
      );

      unsubBills = onSnapshot(
        billsQuery,
        (snapshot) => {
          const raw: Bill[] = [];
          snapshot.forEach((docSnap) => {
            raw.push({
              id: docSnap.id,
              ...(docSnap.data() as Omit<Bill, 'id'>),
            });
          });
          latestBills = raw;
          hasBillsSnapshot = true;
          emitDecorated();
        },
        (error) => {
          console.error('Error fetching tenant bills:', error);
          propBillsErrored = true;
          hasBillsSnapshot = true;
          if (!uid && onError) {
            onError(error);
          } else {
            emitDecorated();
          }
        }
      );

      unsubPayments = onSnapshot(
        paymentsQuery,
        (snapshot) => {
          const list: PaymentSubmission[] = [];
          snapshot.forEach((docSnap) => {
            list.push({
              id: docSnap.id,
              ...(docSnap.data() as Omit<PaymentSubmission, 'id'>),
            });
          });
          latestPayments = list;
          emitDecorated();
        },
        (error) => {
          console.warn('Error fetching payments for bills decoration:', error);
        }
      );
    }

    if (uid) {
      const pgBillsQuery = query(
        collection(db, 'pg_bills'),
        where('tenantAuthUid', '==', uid),
        limit(100)
      );

      unsubPgBills = onSnapshot(
        pgBillsQuery,
        (snapshot) => {
          const allPg: Bill[] = [];
          snapshot.forEach((docSnap) => {
            allPg.push(mapPgBillToBill(docSnap.id, docSnap.data() as Record<string, any>));
          });
          const matchingTenant = tenantId ? allPg.filter((b) => b.tenantId === tenantId) : [];
          latestPgBills = matchingTenant.length > 0 ? matchingTenant : allPg;
          hasPgBillsSnapshot = true;
          emitDecorated();
        },
        (error) => {
          console.warn('Error fetching PG tenant bills:', error);
          hasPgBillsSnapshot = true;
          if (propBillsErrored && onError) {
            onError(error);
          } else {
            emitDecorated();
          }
        }
      );
    }

    return () => {
      unsubBills();
      unsubPayments();
      unsubPgBills();
    };
  },

  /**
   * Subscribes to real-time payment submissions for the authenticated tenant
   */
  subscribeTenantPayments(
    tenantId: string,
    onUpdate: (payments: PaymentSubmission[]) => void,
    onError?: (error: any) => void
  ): Unsubscribe {
    const uid = auth.currentUser?.uid || null;
    if (!tenantId && !uid) {
      onUpdate([]);
      return () => {};
    }

    let propPayments: PaymentSubmission[] = [];
    let pgPayments: PaymentSubmission[] = [];
    let propErrored = false;

    const emitMerged = () => {
      onUpdate(mergePaymentsSorted(propPayments, pgPayments));
    };

    let unsubProp: Unsubscribe = () => {};
    let unsubPg: Unsubscribe = () => {};

    if (tenantId) {
      const paymentsQuery = query(
        collection(db, 'payments'),
        where('tenantId', '==', tenantId),
        limit(50)
      );

      unsubProp = onSnapshot(
        paymentsQuery,
        (snapshot) => {
          const list: PaymentSubmission[] = [];
          snapshot.forEach((docSnap) => {
            list.push({
              id: docSnap.id,
              ...(docSnap.data() as Omit<PaymentSubmission, 'id'>),
            });
          });
          propPayments = list;
          emitMerged();
        },
        (error) => {
          console.error('Error fetching tenant payments:', error);
          propErrored = true;
          if (!uid && onError) {
            onError(error);
          } else {
            emitMerged();
          }
        }
      );
    }

    if (uid) {
      const pgPaymentsQuery = query(
        collection(db, 'pg_payments'),
        where('tenantAuthUid', '==', uid),
        limit(100)
      );

      unsubPg = onSnapshot(
        pgPaymentsQuery,
        (snapshot) => {
          const allPg: PaymentSubmission[] = [];
          snapshot.forEach((docSnap) => {
            allPg.push(
              mapPgPaymentToPaymentSubmission(docSnap.id, docSnap.data() as Record<string, any>)
            );
          });
          const matchingTenant = tenantId ? allPg.filter((p) => p.tenantId === tenantId) : [];
          pgPayments = matchingTenant.length > 0 ? matchingTenant : allPg;
          emitMerged();
        },
        (error) => {
          console.warn('Error fetching PG tenant payments:', error);
          if (propErrored && onError) {
            onError(error);
          } else {
            emitMerged();
          }
        }
      );
    }

    return () => {
      unsubProp();
      unsubPg();
    };
  },

  /**
   * Subscribes to real-time documents for the authenticated tenant (tenant-specific + property-level)
   */
  subscribeTenantDocuments(
    tenantId: string,
    propertyId?: string,
    onUpdate?: (docs: TenantDocument[]) => void,
    onError?: (error: any) => void
  ): Unsubscribe {
    if (!tenantId && !propertyId) {
      if (onUpdate) onUpdate([]);
      return () => {};
    }

    // Query 1: Tenant-specific documents
    const qTenant = query(
      collection(db, 'documents'),
      where('tenantId', '==', tenantId),
      limit(50)
    );

    let tenantDocs: TenantDocument[] = [];
    let propertyDocs: TenantDocument[] = [];

    const mergeAndSort = () => {
      const docMap = new Map<string, TenantDocument>();
      tenantDocs.forEach((d) => { if (d.id) docMap.set(d.id, d); });
      propertyDocs.forEach((d) => { if (d.id) docMap.set(d.id, d); });

      const combined = Array.from(docMap.values());
      combined.sort((a, b) => (b.uploadedAt || '').localeCompare(a.uploadedAt || ''));
      if (onUpdate) onUpdate(combined);
    };

    const unsubTenant = onSnapshot(
      qTenant,
      (snap) => {
        tenantDocs = [];
        snap.forEach((docSnap) => {
          tenantDocs.push({
            id: docSnap.id,
            ...(docSnap.data() as Omit<TenantDocument, 'id'>),
          });
        });
        mergeAndSort();
      },
      (err) => {
        console.error('Error fetching tenant documents:', err);
        if (onError) onError(err);
      }
    );

    let unsubProp = () => {};
    if (propertyId) {
      const qProp = query(
        collection(db, 'documents'),
        where('propertyId', '==', propertyId),
        limit(50)
      );
      unsubProp = onSnapshot(
        qProp,
        (snap) => {
          propertyDocs = [];
          snap.forEach((docSnap) => {
            const data = docSnap.data() as Omit<TenantDocument, 'id'>;
            // Only include property-level documents (without a conflicting different tenantId)
            if (!data.tenantId || data.tenantId === tenantId) {
              propertyDocs.push({
                id: docSnap.id,
                ...data,
              });
            }
          });
          mergeAndSort();
        },
        (err) => {
          console.error('Error fetching property documents:', err);
        }
      );
    }

    return () => {
      unsubTenant();
      unsubProp();
    };
  },

  /**
   * Fetches single document metadata by ID
   */
  async fetchDocumentDetails(documentId: string): Promise<TenantDocument | null> {
    if (!documentId) return null;
    try {
      const snap = await getDoc(doc(db, 'documents', documentId));
      if (snap.exists()) {
        return { id: snap.id, ...(snap.data() as Omit<TenantDocument, 'id'>) };
      }
      return null;
    } catch (error) {
      console.warn('Failed to fetch document details:', error);
      return null;
    }
  },

  /**
   * Subscribes to payments for a specific bill
   */
  subscribeBillPayments(
    billId: string,
    onUpdate: (payments: PaymentSubmission[]) => void,
    onError?: (error: any) => void
  ): Unsubscribe {
    if (!billId) {
      onUpdate([]);
      return () => {};
    }

    if (billId.startsWith('pgbill_')) {
      const uid = auth.currentUser?.uid;
      if (!uid) {
        onUpdate([]);
        return () => {};
      }
      let latestPgBillPayments: PaymentSubmission[] = [];
      let latestSubPayments: PaymentSubmission[] = [];
      const emitCombined = () => {
        onUpdate(mergePaymentsSorted(latestSubPayments, latestPgBillPayments));
      };

      const pgBillPaymentsQuery = query(
        collection(db, 'pg_payments'),
        where('tenantAuthUid', '==', uid),
        limit(100)
      );
      const subPaymentsQuery = query(
        collection(db, 'payments'),
        where('tenantAuthUid', '==', uid),
        limit(100)
      );

      const unsubPg = onSnapshot(
        pgBillPaymentsQuery,
        (snapshot) => {
          const list: PaymentSubmission[] = [];
          snapshot.forEach((docSnap) => {
            const raw = docSnap.data() as Record<string, any>;
            const matchesBill =
              raw.pgBillId === billId ||
              (Array.isArray(raw.allocations) &&
                raw.allocations.some((a: any) => a && a.billId === billId));
            if (matchesBill) {
              list.push(mapPgPaymentToPaymentSubmission(docSnap.id, raw));
            }
          });
          latestPgBillPayments = list;
          emitCombined();
        },
        (error) => {
          console.error('Error fetching PG bill payments:', error);
          if (onError) onError(error);
        }
      );

      const unsubSub = onSnapshot(
        subPaymentsQuery,
        (snapshot) => {
          const list: PaymentSubmission[] = [];
          snapshot.forEach((docSnap) => {
            const raw = docSnap.data() as Omit<PaymentSubmission, 'id'>;
            if (raw.billId === billId) {
              list.push({ id: docSnap.id, ...raw });
            }
          });
          latestSubPayments = list;
          emitCombined();
        },
        (error) => {
          console.warn('Error fetching PG bill submissions:', error);
        }
      );

      return () => {
        unsubPg();
        unsubSub();
      };
    }

    const billPaymentsQuery = query(
      collection(db, 'payments'),
      where('billId', '==', billId)
    );

    return onSnapshot(
      billPaymentsQuery,
      (snapshot) => {
        const list: PaymentSubmission[] = [];
        snapshot.forEach((docSnap) => {
          list.push({
            id: docSnap.id,
            ...(docSnap.data() as Omit<PaymentSubmission, 'id'>),
          });
        });

        list.sort((a, b) => {
          const timeA = a.submittedAt || a.createdAt || '';
          const timeB = b.submittedAt || b.createdAt || '';
          return timeB.localeCompare(timeA);
        });

        onUpdate(list);
      },
      (error) => {
        console.error('Error fetching bill payments:', error);
        if (onError) onError(error);
      }
    );
  },

  /**
   * Submits a new payment for landlord verification (status: 'pending')
   */
  async submitTenantPayment(payment: Omit<PaymentSubmission, 'id' | 'createdAt'>): Promise<PaymentSubmission> {
    if (!payment.amount || payment.amount <= 0) {
      throw new Error('Payment amount must be greater than zero.');
    }
    if (!payment.transactionId || !payment.transactionId.trim()) {
      throw new Error('Transaction ID / UTR is required.');
    }

    const nowIso = new Date().toISOString();
    const dataData: Omit<PaymentSubmission, 'id'> = {
      ...payment,
      amount: payment.amount,
      amountPaid: payment.amountPaid || payment.amount,
      transactionId: payment.transactionId.trim(),
      status: 'pending',
      submittedAt: payment.submittedAt || nowIso,
      createdAt: nowIso,
    };

    const docRef = await addDoc(collection(db, 'payments'), dataData);

    // 1. Fetch tenant name & unit info for accurate notification content
    let tenantName = 'Tenant';
    let unitLabel = 'Room';
    try {
      if (payment.tenantId) {
        const tSnap = await getDoc(doc(db, 'tenants', payment.tenantId));
        if (tSnap.exists()) {
          const tData = tSnap.data();
          if (tData.name) tenantName = tData.name.trim();
          const uId = payment.unitId || tData.unitId;
          if (uId) {
            const uSnap = await getDoc(doc(db, 'units', uId));
            if (uSnap.exists() && uSnap.data().unitNumber) {
              const uNum = uSnap.data().unitNumber;
              unitLabel = isNaN(Number(uNum)) ? uNum : `Room ${uNum}`;
            }
          }
        }
      }
    } catch (infoErr) {
      console.warn('Could not fetch tenant/unit info for payment notification:', infoErr);
    }

    const formattedAmount = Number(payment.amount).toLocaleString('en-IN');
    const landlordTitle = 'New Payment Submitted';
    const landlordBody = `${tenantName} submitted a payment of ₹${formattedAmount} for ${unitLabel}.`;

    // 2. Create in-app notification for the landlord
    try {
      if (payment.ownerId) {
        await addDoc(collection(db, 'notifications'), {
          recipientUserId: payment.ownerId,
          ownerId: payment.ownerId,
          tenantId: payment.tenantId || '',
          type: 'payment_submitted',
          notificationType: 'payment_submitted',
          title: landlordTitle,
          message: landlordBody,
          body: landlordBody,
          relatedPaymentId: docRef.id,
          relatedBillId: payment.billId || '',
          relatedTenantId: payment.tenantId || '',
          relatedPropertyId: payment.propertyId || '',
          isRead: false,
          createdAt: nowIso,
        });
      }
    } catch (landlordNotifErr) {
      console.warn('Landlord notification creation skipped:', landlordNotifErr);
    }

    // 3. Dispatch instant Android status-bar push notification to landlord
    try {
      if (payment.ownerId) {
        const ownerSnap = await getDoc(doc(db, 'users', payment.ownerId));
        if (ownerSnap.exists()) {
          const ownerData = ownerSnap.data();
          const landlordTokens: string[] = Array.isArray(ownerData.notificationTokens)
            ? ownerData.notificationTokens
            : [];
          if (landlordTokens.length > 0) {
            await notificationService.sendPushNotificationDirect({
              tokens: landlordTokens,
              title: landlordTitle,
              body: landlordBody,
              data: {
                type: 'payment_submitted',
                notificationType: 'payment_submitted',
                paymentId: docRef.id,
                billId: payment.billId || '',
                tenantId: payment.tenantId || '',
                amount: String(payment.amount),
              },
            });
          }
        }
      }
    } catch (pushErr) {
      console.warn('Landlord push dispatch skipped:', pushErr);
    }

    // 4. Create in-app notification for the tenant
    try {
      await addDoc(collection(db, 'notifications'), {
        tenantId: payment.tenantId,
        tenantAuthUid: payment.tenantAuthUid,
        ownerId: payment.ownerId,
        notificationType: 'payment_submitted',
        title: '💳 Payment Submitted',
        body: `Your payment of ₹${formattedAmount} (UTR: ${payment.transactionId.trim()}) has been submitted and is awaiting landlord verification.`,
        relatedBillId: payment.billId,
        relatedPaymentId: docRef.id,
        isRead: false,
        createdAt: nowIso,
      });
    } catch (notifErr) {
      console.warn('Notification creation on payment submit skipped:', notifErr);
    }

    return {
      id: docRef.id,
      ...dataData,
    };
  },

  /**
   * Updates tenant notification preferences in Firestore
   */
  async updateNotificationPreferences(uid: string, prefs: NotificationPreferences, tenantId?: string): Promise<void> {
    if (!uid) return;
    try {
      const userDocRef = doc(db, 'users', uid);
      await updateDoc(userDocRef, {
        notificationPreferences: prefs,
        updatedAt: new Date().toISOString(),
      });

      if (tenantId) {
        try {
          const tenantDocRef = doc(db, 'tenants', tenantId);
          await updateDoc(tenantDocRef, {
            notificationPreferences: prefs,
            updatedAt: new Date().toISOString(),
          });
        } catch (e) {
          console.log('Note: Tenant document preferences update skipped.', e);
        }
      }
    } catch (error) {
      console.warn('Failed to update notification preferences:', error);
      throw error;
    }
  },

  /**
   * Fetches single payment submission details by ID
   */
  async fetchPaymentDetails(paymentId: string): Promise<PaymentSubmission | null> {
    if (!paymentId) return null;
    try {
      const snap = await getDoc(doc(db, 'payments', paymentId));
      if (snap.exists()) {
        return { id: snap.id, ...(snap.data() as Omit<PaymentSubmission, 'id'>) };
      }
    } catch (error) {
      console.warn('Failed to fetch payment details:', error);
    }

    try {
      const pgSnap = await getDoc(doc(db, 'pg_payments', paymentId));
      if (pgSnap.exists()) {
        return mapPgPaymentToPaymentSubmission(pgSnap.id, pgSnap.data() as Record<string, any>);
      }
      return null;
    } catch (error) {
      console.warn('Failed to fetch PG payment details:', error);
      return null;
    }
  },

  /**
   * Fetches single bill document details by ID with accurate month-wise payment allocation
   */
  async fetchBillDetails(billId: string): Promise<Bill | null> {
    if (!billId) return null;
    try {
      if (!billId.startsWith('pgbill_')) {
        const snap = await getDoc(doc(db, 'bills', billId));
        if (snap.exists()) {
          const rawBill = { id: snap.id, ...(snap.data() as Omit<Bill, 'id'>) };

          if (rawBill.tenantId) {
            try {
              const [billsSnap, paySnap] = await Promise.all([
                getDocs(query(collection(db, 'bills'), where('tenantId', '==', rawBill.tenantId), limit(50))),
                getDocs(query(collection(db, 'payments'), where('tenantId', '==', rawBill.tenantId), limit(50))),
              ]);

              const allTenantBills: Bill[] = [];
              billsSnap.forEach((d) => {
                allTenantBills.push({ id: d.id, ...(d.data() as Omit<Bill, 'id'>) });
              });

              const allTenantPayments: PaymentSubmission[] = [];
              paySnap.forEach((d) => {
                allTenantPayments.push({ id: d.id, ...(d.data() as Omit<PaymentSubmission, 'id'>) });
              });

              const decorated = decorateTenantBills(allTenantBills, allTenantPayments);
              const match = decorated.find((b) => b.id === billId);
              if (match) return match;
            } catch (multiErr) {
              console.warn('Could not decorate across all tenant bills, falling back to single bill allocation:', multiErr);
            }
          }

          const allocation = calculateBillAllocation(rawBill);
          return {
            ...rawBill,
            subtotal: allocation.subtotal,
            previousDue: allocation.previousDue,
            totalAmount: allocation.totalPayable,
            paidAmount: allocation.totalApprovedPaid,
            remainingAmount: allocation.totalOutstanding,
            paymentStatus: allocation.paymentStatus,
            previousDuePaid: allocation.previousDuePaid,
            previousDueRemaining: allocation.previousDueRemaining,
            currentBillPaid: allocation.currentBillPaid,
            currentBillRemaining: allocation.currentBillRemaining,
            monthWiseAccounting: allocation.monthWiseAccounting,
          };
        }
      }

      const pgSnap = await getDoc(doc(db, 'pg_bills', billId));
      if (pgSnap.exists()) {
        return mapPgBillToBill(pgSnap.id, pgSnap.data() as Record<string, any>);
      }
      return null;
    } catch (error) {
      console.warn('Failed to fetch bill details:', error);
      return null;
    }
  },

  /**
   * Fetches tenant document details (supports both Property tenants and PG tenants)
   */
  async fetchTenantDetails(tenantId: string): Promise<TenantDetails | null> {
    if (tenantId) {
      try {
        const snap = await getDoc(doc(db, 'tenants', tenantId));
        if (snap.exists()) {
          return { id: snap.id, ...(snap.data() as Omit<TenantDetails, 'id'>) };
        }
      } catch (error) {
        console.warn('Property tenant lookup skipped, checking PG tenant:', error);
      }
    }

    const pgMatch = await fetchPgTenantDocForCurrentUser(tenantId);
    if (pgMatch) {
      return mapPgTenantToTenantDetails(pgMatch.id, pgMatch.data);
    }
    return null;
  },

  /**
   * Fetches property document details (falls back to PG tenant metadata when pgId is used)
   */
  async fetchPropertyDetails(propertyId: string): Promise<Property | null> {
    if (propertyId) {
      try {
        const snap = await getDoc(doc(db, 'properties', propertyId));
        if (snap.exists()) {
          return { id: snap.id, ...(snap.data() as Omit<Property, 'id'>) };
        }
      } catch (error) {
        console.warn('Property lookup skipped, checking PG tenant metadata:', error);
      }
    }

    const pgMatch = await fetchPgTenantDocForCurrentUser(undefined, propertyId);
    if (pgMatch) {
      return mapPgTenantToProperty(pgMatch.data, propertyId);
    }
    return null;
  },

  /**
   * Subscribes to real-time property details (with PG fallback)
   */
  subscribePropertyDetails(
    propertyId: string,
    onUpdate: (property: Property | null) => void,
    onError?: (error: any) => void
  ): Unsubscribe {
    if (!propertyId) {
      onUpdate(null);
      return () => {};
    }

    const propDocRef = doc(db, 'properties', propertyId);
    return onSnapshot(
      propDocRef,
      async (snap) => {
        if (snap.exists()) {
          onUpdate({ id: snap.id, ...(snap.data() as Omit<Property, 'id'>) });
        } else {
          const pgMatch = await fetchPgTenantDocForCurrentUser(undefined, propertyId);
          onUpdate(pgMatch ? mapPgTenantToProperty(pgMatch.data, propertyId) : null);
        }
      },
      async (error) => {
        const pgMatch = await fetchPgTenantDocForCurrentUser(undefined, propertyId);
        if (pgMatch) {
          onUpdate(mapPgTenantToProperty(pgMatch.data, propertyId));
        } else {
          console.error('Error listening to property details:', error);
          if (onError) onError(error);
        }
      }
    );
  },

  /**
   * Fetches unit document details (falls back to PG Room & Bed metadata)
   */
  async fetchUnitDetails(unitId: string): Promise<Unit | null> {
    if (unitId) {
      try {
        const snap = await getDoc(doc(db, 'units', unitId));
        if (snap.exists()) {
          return { id: snap.id, ...(snap.data() as Omit<Unit, 'id'>) };
        }
      } catch (error) {
        console.warn('Unit lookup skipped, checking PG tenant metadata:', error);
      }
    }

    const pgMatch = await fetchPgTenantDocForCurrentUser(undefined, undefined, unitId);
    if (pgMatch) {
      return mapPgTenantToUnit(pgMatch.data);
    }
    return null;
  },

  /**
   * Fetches landlord business/bill settings
   */
  async fetchLandlordSettings(ownerId: string): Promise<BillSettings | null> {
    if (!ownerId) return null;
    try {
      const snap = await getDoc(doc(db, 'settings', ownerId));
      if (snap.exists()) {
        return { id: snap.id, ...(snap.data() as Omit<BillSettings, 'id'>) };
      }
      return null;
    } catch (error) {
      console.warn('Failed to fetch landlord settings:', error);
      return null;
    }
  },
};

export default tenantDataService;
