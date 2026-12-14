/**
 * RENTORA PG MANAGEMENT MODULE - DATA & BUSINESS LOGIC SERVICE (PHASE 1)
 * Completely isolated from Property Management & Tenant APK collections.
 */

(function () {
  'use strict';

  const PG_DEMO_FIXTURES = {
    pgProperties: [
      {
        id: 'pg-demo-krishna',
        ownerId: 'demo-user-1',
        name: 'Shree Krishna PG',
        address: 'Plot 14, Sector 22, Noida, UP 201301',
        pgType: 'Boys',
        totalFloors: 3,
        totalRooms: 4,
        foodAvailability: 'Both',
        rentConfigVersion: 1,
        sharingConfigs: [
          { id: 'single', sharingName: 'Single', bedCount: 1, withFoodRent: 9000, withoutFoodRent: 7000 },
          { id: 'double', sharingName: 'Double', bedCount: 2, withFoodRent: 7500, withoutFoodRent: 6000 },
          { id: 'triple', sharingName: 'Triple', bedCount: 3, withFoodRent: 6500, withoutFoodRent: 5000 },
          { id: 'share_4', sharingName: '4 Sharing', bedCount: 4, withFoodRent: 5500, withoutFoodRent: 4200 }
        ],
        isDeleted: false,
        createdAt: '2026-09-01T10:00:00Z'
      },
      {
        id: 'pg-demo-ram',
        ownerId: 'demo-user-1',
        name: 'Ram PG',
        address: 'B-18, Malviya Nagar, Jaipur 302017',
        pgType: 'Co-living',
        totalFloors: 2,
        totalRooms: 2,
        foodAvailability: 'With Food',
        rentConfigVersion: 1,
        sharingConfigs: [
          { id: 'double', sharingName: 'Double', bedCount: 2, withFoodRent: 7500, withoutFoodRent: 6000 },
          { id: 'triple', sharingName: 'Triple', bedCount: 3, withFoodRent: 6000, withoutFoodRent: 4800 }
        ],
        isDeleted: false,
        createdAt: '2026-09-12T10:00:00Z'
      },
      {
        id: 'pg-demo-sai',
        ownerId: 'demo-user-1',
        name: 'Sai PG',
        address: '42 MG Road, Indiranagar, Bengaluru 560038',
        pgType: 'Girls',
        totalFloors: 2,
        totalRooms: 2,
        foodAvailability: 'Without Food',
        rentConfigVersion: 1,
        sharingConfigs: [
          { id: 'single', sharingName: 'Single', bedCount: 1, withFoodRent: 11000, withoutFoodRent: 9500 },
          { id: 'double', sharingName: 'Double', bedCount: 2, withFoodRent: 9500, withoutFoodRent: 8000 }
        ],
        isDeleted: false,
        createdAt: '2026-09-20T10:00:00Z'
      }
    ],
    pgRooms: [
      { id: 'pgr-101', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomNumber: '101', floor: '1st Floor', sharingType: 'Single', totalBeds: 1, defaultBedRent: 7000 },
      { id: 'pgr-102', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomNumber: '102', floor: '1st Floor', sharingType: 'Double', totalBeds: 2, defaultBedRent: 6500 },
      { id: 'pgr-103', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomNumber: '103', floor: '2nd Floor', sharingType: 'Triple', totalBeds: 3, defaultBedRent: 6500 },
      { id: 'pgr-104', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomNumber: '104', floor: '2nd Floor', sharingType: 'Custom', customSharingCount: 4, totalBeds: 4, defaultBedRent: 5500 },
      { id: 'pgr-201', ownerId: 'demo-user-1', pgId: 'pg-demo-ram', roomNumber: '201', floor: '1st Floor', sharingType: 'Double', totalBeds: 2, defaultBedRent: 7500 },
      { id: 'pgr-202', ownerId: 'demo-user-1', pgId: 'pg-demo-ram', roomNumber: '202', floor: '2nd Floor', sharingType: 'Triple', totalBeds: 3, defaultBedRent: 6000 },
      { id: 'pgr-301', ownerId: 'demo-user-1', pgId: 'pg-demo-sai', roomNumber: '301', floor: '1st Floor', sharingType: 'Single', totalBeds: 1, defaultBedRent: 9500 },
      { id: 'pgr-302', ownerId: 'demo-user-1', pgId: 'pg-demo-sai', roomNumber: '302', floor: '2nd Floor', sharingType: 'Double', totalBeds: 2, defaultBedRent: 8000 }
    ],
    pgBeds: [
      { id: 'pgb-1', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-101', roomNumber: '101', bedNumber: 'Bed 1', status: 'occupied', monthlyRent: 7000, currentTenantId: 'pgt-1', currentTenantName: 'Rahul Sharma' },
      { id: 'pgb-2', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-102', roomNumber: '102', bedNumber: 'Bed 1', status: 'occupied', monthlyRent: 7500, currentTenantId: 'pgt-2', currentTenantName: 'Priya Kumari' },
      { id: 'pgb-3', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-102', roomNumber: '102', bedNumber: 'Bed 2', status: 'vacant', monthlyRent: 6000, currentTenantId: null, currentTenantName: null },
      { id: 'pgb-4', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-103', roomNumber: '103', bedNumber: 'Bed 1', status: 'occupied', monthlyRent: 6500, currentTenantId: 'pgt-4', currentTenantName: 'Vikram Singh' },
      { id: 'pgb-5', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-103', roomNumber: '103', bedNumber: 'Bed 2', status: 'vacant', monthlyRent: 5000, currentTenantId: null, currentTenantName: null },
      { id: 'pgb-6', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-103', roomNumber: '103', bedNumber: 'Bed 3', status: 'occupied', monthlyRent: 5000, currentTenantId: 'pgt-3', currentTenantName: 'Aman Kumar' },
      { id: 'pgb-7', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-104', roomNumber: '104', bedNumber: 'Bed 1', status: 'occupied', monthlyRent: 5500, currentTenantId: 'pgt-5', currentTenantName: 'Rohit Verma' },
      { id: 'pgb-8', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-104', roomNumber: '104', bedNumber: 'Bed 2', status: 'vacant', monthlyRent: 5500, currentTenantId: null, currentTenantName: null },
      { id: 'pgb-9', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-104', roomNumber: '104', bedNumber: 'Bed 3', status: 'vacant', monthlyRent: 5500, currentTenantId: null, currentTenantName: null },
      { id: 'pgb-10', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-104', roomNumber: '104', bedNumber: 'Bed 4', status: 'vacant', monthlyRent: 5500, currentTenantId: null, currentTenantName: null },
      { id: 'pgb-11', ownerId: 'demo-user-1', pgId: 'pg-demo-ram', roomId: 'pgr-201', roomNumber: '201', bedNumber: 'Bed 1', status: 'occupied', monthlyRent: 7500, currentTenantId: 'pgt-6', currentTenantName: 'Nitin Joshi' },
      { id: 'pgb-12', ownerId: 'demo-user-1', pgId: 'pg-demo-ram', roomId: 'pgr-201', roomNumber: '201', bedNumber: 'Bed 2', status: 'vacant', monthlyRent: 7500, currentTenantId: null, currentTenantName: null },
      { id: 'pgb-13', ownerId: 'demo-user-1', pgId: 'pg-demo-ram', roomId: 'pgr-202', roomNumber: '202', bedNumber: 'Bed 1', status: 'occupied', monthlyRent: 6000, currentTenantId: 'pgt-7', currentTenantName: 'Karan Mehta' },
      { id: 'pgb-14', ownerId: 'demo-user-1', pgId: 'pg-demo-ram', roomId: 'pgr-202', roomNumber: '202', bedNumber: 'Bed 2', status: 'vacant', monthlyRent: 6000, currentTenantId: null, currentTenantName: null },
      { id: 'pgb-15', ownerId: 'demo-user-1', pgId: 'pg-demo-ram', roomId: 'pgr-202', roomNumber: '202', bedNumber: 'Bed 3', status: 'vacant', monthlyRent: 6000, currentTenantId: null, currentTenantName: null },
      { id: 'pgb-16', ownerId: 'demo-user-1', pgId: 'pg-demo-sai', roomId: 'pgr-301', roomNumber: '301', bedNumber: 'Bed 1', status: 'occupied', monthlyRent: 9500, currentTenantId: 'pgt-8', currentTenantName: 'Sneha Nair' },
      { id: 'pgb-17', ownerId: 'demo-user-1', pgId: 'pg-demo-sai', roomId: 'pgr-302', roomNumber: '302', bedNumber: 'Bed 1', status: 'vacant', monthlyRent: 8000, currentTenantId: null, currentTenantName: null },
      { id: 'pgb-18', ownerId: 'demo-user-1', pgId: 'pg-demo-sai', roomId: 'pgr-302', roomNumber: '302', bedNumber: 'Bed 2', status: 'vacant', monthlyRent: 8000, currentTenantId: null, currentTenantName: null }
    ],
    pgTenants: [
      {
        id: 'pgt-1', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-101', bedId: 'pgb-1',
        name: 'Rahul Sharma', mobile: '9876543210', mobileNumber: '9876543210', email: 'rahul.sharma@gmail.com',
        gender: 'male', occupation: 'Software Engineer', totalMembers: 1, currentAddress: 'Lucknow, UP',
        emergencyContact: '9876500001', idProofType: 'Aadhaar Card', documentNumber: '123456789012',
        sharingType: 'Single', sharingConfigId: 'single', foodPreference: 'Without Food',
        roomNumber: '101', bedNumber: 'Bed 1', monthlyRent: 7000, applicableMonthlyRent: 7000,
        rentConfigVersion: 1, rentConfigReference: 'pg-demo-krishna:single:v1', allocationDate: '2026-10-01',
        status: 'active', moveInDate: '2026-10-01',
        advancePeriod: '2026-12', advanceDueAmount: 7000, advancePaidAmount: 7000, advanceRemainingAmount: 0, advancePaymentStatus: 'paid',
        securityDepositAmount: 7000, securityDepositPaidAmount: 7000, securityDepositRemainingAmount: 0, securityDepositStatus: 'paid', securityDepositRefundable: true,
        paymentStatus: 'paid', accountStatus: 'active', loginStatus: 'active', tenantAuthUid: 'demo_auth_9876543210', authLoginId: '9876543210', isFirstLogin: false,
        createdAt: '2026-10-01T10:00:00Z'
      },
      {
        id: 'pgt-2', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-102', bedId: 'pgb-2',
        name: 'Priya Kumari', mobile: '9822211002', mobileNumber: '9822211002', email: 'priya.kumari@gmail.com',
        gender: 'female', occupation: 'Student', totalMembers: 1, currentAddress: 'Patna, Bihar',
        emergencyContact: '9822200002', idProofType: 'Aadhaar Card', documentNumber: '234567890123',
        sharingType: 'Double', sharingConfigId: 'double', foodPreference: 'With Food',
        roomNumber: '102', bedNumber: 'Bed 1', monthlyRent: 7500, applicableMonthlyRent: 7500,
        rentConfigVersion: 1, rentConfigReference: 'pg-demo-krishna:double:v1', allocationDate: '2026-10-03',
        status: 'active', moveInDate: '2026-10-03',
        advancePeriod: '2026-12', advanceDueAmount: 7500, advancePaidAmount: 4000, advanceRemainingAmount: 3500, advancePaymentStatus: 'partial',
        securityDepositAmount: 6500, securityDepositPaidAmount: 6500, securityDepositRemainingAmount: 0, securityDepositStatus: 'paid', securityDepositRefundable: true,
        paymentStatus: 'partial', accountStatus: 'active', loginStatus: 'active', tenantAuthUid: 'demo_auth_9822211002', authLoginId: '9822211002', isFirstLogin: true, hasTempCredentialVault: true,
        createdAt: '2026-10-03T10:00:00Z'
      },
      {
        id: 'pgt-3', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-103', bedId: 'pgb-6',
        name: 'Aman Kumar', mobile: '9711122334', mobileNumber: '9711122334', email: 'aman.k@gmail.com',
        gender: 'male', occupation: 'Analyst', totalMembers: 1, currentAddress: 'Kanpur, UP',
        emergencyContact: '9711100003', idProofType: 'PAN Card', documentNumber: 'ABCDE1234F',
        sharingType: 'Triple', sharingConfigId: 'triple', foodPreference: 'Without Food',
        roomNumber: '103', bedNumber: 'Bed 3', monthlyRent: 5000, applicableMonthlyRent: 5000,
        rentConfigVersion: 1, rentConfigReference: 'pg-demo-krishna:triple:v1', allocationDate: '2026-10-06',
        status: 'active', moveInDate: '2026-10-06',
        advancePeriod: '2026-12', advanceDueAmount: 5000, advancePaidAmount: 5000, advanceRemainingAmount: 0, advancePaymentStatus: 'paid',
        securityDepositAmount: 6500, securityDepositPaidAmount: 6500, securityDepositRemainingAmount: 0, securityDepositStatus: 'paid', securityDepositRefundable: true,
        paymentStatus: 'paid', accountStatus: 'active', loginStatus: 'active', authLoginId: '9711122334', isFirstLogin: false,
        createdAt: '2026-10-06T10:00:00Z'
      },
      {
        id: 'pgt-4', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-103', bedId: 'pgb-4',
        name: 'Vikram Singh', mobile: '9654321098', mobileNumber: '9654321098', email: 'vikram.singh@gmail.com',
        gender: 'male', occupation: 'Engineer', totalMembers: 1, currentAddress: 'Jaipur, RJ',
        emergencyContact: '9654300004', idProofType: 'Voter ID', documentNumber: 'RJD1234567',
        sharingType: 'Triple', sharingConfigId: 'triple', foodPreference: 'With Food',
        roomNumber: '103', bedNumber: 'Bed 1', monthlyRent: 6500, applicableMonthlyRent: 6500,
        rentConfigVersion: 1, rentConfigReference: 'pg-demo-krishna:triple:v1', allocationDate: '2026-09-15',
        status: 'active', moveInDate: '2026-09-15',
        advancePeriod: '2026-12', advanceDueAmount: 6500, advancePaidAmount: 6500, advanceRemainingAmount: 0, advancePaymentStatus: 'paid',
        securityDepositAmount: 6500, securityDepositPaidAmount: 6500, securityDepositRemainingAmount: 0, securityDepositStatus: 'paid', securityDepositRefundable: true,
        paymentStatus: 'paid', accountStatus: 'active', loginStatus: 'active', authLoginId: '9654321098', isFirstLogin: false,
        createdAt: '2026-09-15T10:00:00Z'
      },
      {
        id: 'pgt-5', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-104', bedId: 'pgb-7',
        name: 'Rohit Verma', mobile: '9910088776', mobileNumber: '9910088776', email: 'rohit.verma@gmail.com',
        gender: 'male', occupation: 'Student', totalMembers: 1, currentAddress: 'Agra, UP',
        emergencyContact: '9910000005', idProofType: 'Aadhaar Card', documentNumber: '345678901234',
        sharingType: '4 Sharing', sharingConfigId: 'share_4', foodPreference: 'With Food',
        roomNumber: '104', bedNumber: 'Bed 1', monthlyRent: 5500, applicableMonthlyRent: 5500,
        rentConfigVersion: 1, rentConfigReference: 'pg-demo-krishna:share_4:v1', allocationDate: '2026-09-20',
        status: 'active', moveInDate: '2026-09-20',
        advancePeriod: '2026-12', advanceDueAmount: 5500, advancePaidAmount: 0, advanceRemainingAmount: 5500, advancePaymentStatus: 'unpaid',
        securityDepositAmount: 5500, securityDepositPaidAmount: 3000, securityDepositRemainingAmount: 2500, securityDepositStatus: 'partial', securityDepositRefundable: true,
        paymentStatus: 'unpaid', accountStatus: 'not_created', loginStatus: 'not_created', authLoginId: null, isFirstLogin: false,
        createdAt: '2026-09-20T10:00:00Z'
      },
      {
        id: 'pgt-6', ownerId: 'demo-user-1', pgId: 'pg-demo-ram', roomId: 'pgr-201', bedId: 'pgb-11',
        name: 'Nitin Joshi', mobile: '9811177665', mobileNumber: '9811177665', email: 'nitin.joshi@gmail.com',
        gender: 'male', occupation: 'Consultant', totalMembers: 1, currentAddress: 'Kota, RJ',
        emergencyContact: '9811100006', idProofType: 'PAN Card', documentNumber: 'FGHIJ5678K',
        sharingType: 'Double', sharingConfigId: 'double', foodPreference: 'With Food',
        roomNumber: '201', bedNumber: 'Bed 1', monthlyRent: 7500, applicableMonthlyRent: 7500,
        rentConfigVersion: 1, rentConfigReference: 'pg-demo-ram:double:v1', allocationDate: '2026-10-02',
        status: 'active', moveInDate: '2026-10-02',
        advancePeriod: '2026-12', advanceDueAmount: 7500, advancePaidAmount: 7500, advanceRemainingAmount: 0, advancePaymentStatus: 'paid',
        securityDepositAmount: 7500, securityDepositPaidAmount: 7500, securityDepositRemainingAmount: 0, securityDepositStatus: 'paid', securityDepositRefundable: true,
        paymentStatus: 'paid', accountStatus: 'active', loginStatus: 'active', authLoginId: '9811177665', isFirstLogin: false,
        createdAt: '2026-10-02T10:00:00Z'
      },
      {
        id: 'pgt-7', ownerId: 'demo-user-1', pgId: 'pg-demo-ram', roomId: 'pgr-202', bedId: 'pgb-13',
        name: 'Karan Mehta', mobile: '9833344556', mobileNumber: '9833344556', email: 'karan.mehta@gmail.com',
        gender: 'male', occupation: 'Student', totalMembers: 1, currentAddress: 'Udaipur, RJ',
        emergencyContact: '9833300007', idProofType: 'Aadhaar Card', documentNumber: '456789012345',
        sharingType: 'Triple', sharingConfigId: 'triple', foodPreference: 'With Food',
        roomNumber: '202', bedNumber: 'Bed 1', monthlyRent: 6000, applicableMonthlyRent: 6000,
        rentConfigVersion: 1, rentConfigReference: 'pg-demo-ram:triple:v1', allocationDate: '2026-10-05',
        status: 'active', moveInDate: '2026-10-05',
        advancePeriod: '2026-12', advanceDueAmount: 6000, advancePaidAmount: 0, advanceRemainingAmount: 6000, advancePaymentStatus: 'unpaid',
        securityDepositAmount: 6000, securityDepositPaidAmount: 6000, securityDepositRemainingAmount: 0, securityDepositStatus: 'paid', securityDepositRefundable: true,
        paymentStatus: 'unpaid', accountStatus: 'not_created', loginStatus: 'not_created', authLoginId: null, isFirstLogin: false,
        createdAt: '2026-10-05T10:00:00Z'
      },
      {
        id: 'pgt-8', ownerId: 'demo-user-1', pgId: 'pg-demo-sai', roomId: 'pgr-301', bedId: 'pgb-16',
        name: 'Sneha Nair', mobile: '9744455667', mobileNumber: '9744455667', email: 'sneha.nair@gmail.com',
        gender: 'female', occupation: 'Designer', totalMembers: 1, currentAddress: 'Kochi, KL',
        emergencyContact: '9744400008', idProofType: 'Passport', documentNumber: 'Z1234567',
        sharingType: 'Single', sharingConfigId: 'single', foodPreference: 'Without Food',
        roomNumber: '301', bedNumber: 'Bed 1', monthlyRent: 9500, applicableMonthlyRent: 9500,
        rentConfigVersion: 1, rentConfigReference: 'pg-demo-sai:single:v1', allocationDate: '2026-10-04',
        status: 'active', moveInDate: '2026-10-04',
        advancePeriod: '2026-12', advanceDueAmount: 9500, advancePaidAmount: 9500, advanceRemainingAmount: 0, advancePaymentStatus: 'paid',
        securityDepositAmount: 10000, securityDepositPaidAmount: 10000, securityDepositRemainingAmount: 0, securityDepositStatus: 'paid', securityDepositRefundable: true,
        paymentStatus: 'paid', accountStatus: 'active', loginStatus: 'active', authLoginId: '9744455667', isFirstLogin: false,
        createdAt: '2026-10-04T10:00:00Z'
      }
    ],
    pgPayments: [
      { id: 'pgpay-1', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-101', bedId: 'pgb-1', pgTenantId: 'pgt-1', tenantName: 'Rahul Sharma', paymentCategory: 'advance_rent', billingPeriod: '2026-12', expectedAmount: 7000, amount: 7000, paymentDate: '2026-10-01', paymentMethod: 'UPI', paymentStatusAtTime: 'paid', transactionReference: 'UPI-991002', notes: 'Initial advance rent', createdAt: '2026-10-01T10:00:00Z' },
      { id: 'pgpay-2', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-101', bedId: 'pgb-1', pgTenantId: 'pgt-1', tenantName: 'Rahul Sharma', paymentCategory: 'security_deposit', billingPeriod: null, expectedAmount: 7000, amount: 7000, paymentDate: '2026-10-01', paymentMethod: 'UPI', paymentStatusAtTime: 'paid', transactionReference: 'UPI-991003', notes: 'Refundable security deposit', createdAt: '2026-10-01T10:05:00Z' },
      { id: 'pgpay-3', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-102', bedId: 'pgb-2', pgTenantId: 'pgt-2', tenantName: 'Priya Kumari', paymentCategory: 'advance_rent', billingPeriod: '2026-12', expectedAmount: 6500, amount: 4000, paymentDate: '2026-10-03', paymentMethod: 'Cash', paymentStatusAtTime: 'partial', transactionReference: null, notes: 'Partial advance paid at move-in', createdAt: '2026-10-03T10:00:00Z' },
      { id: 'pgpay-4', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-102', bedId: 'pgb-2', pgTenantId: 'pgt-2', tenantName: 'Priya Kumari', paymentCategory: 'security_deposit', billingPeriod: null, expectedAmount: 6500, amount: 6500, paymentDate: '2026-10-03', paymentMethod: 'UPI', paymentStatusAtTime: 'paid', transactionReference: 'UPI-884120', notes: 'Full security deposit', createdAt: '2026-10-03T10:05:00Z' },
      { id: 'pgpay-5', receiptNumber: 'PGREC-202611-0001', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-101', bedId: 'pgb-1', pgTenantId: 'pgt-1', tenantName: 'Rahul Sharma', pgBillId: 'pgbill-demo-1', billNumber: 'PGB-202611-0001', paymentCategory: 'monthly_rent', billingPeriod: '2026-11', expectedAmount: 7000, amount: 7000, remainingBalanceAfterPayment: 0, paymentDate: '2026-11-05', paymentMethod: 'UPI', paymentStatusAtTime: 'paid', transactionReference: 'UTR-NOV-1011', notes: 'Nov 2026 Monthly Rent', createdAt: '2026-11-05T10:00:00Z' },
      { id: 'pgpay-6', receiptNumber: 'PGREC-202611-0002', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', roomId: 'pgr-102', bedId: 'pgb-2', pgTenantId: 'pgt-2', tenantName: 'Priya Kumari', pgBillId: 'pgbill-demo-2', billNumber: 'PGB-202611-0002', paymentCategory: 'monthly_rent', billingPeriod: '2026-11', expectedAmount: 7500, amount: 4500, remainingBalanceAfterPayment: 3000, paymentDate: '2026-11-07', paymentMethod: 'UPI', paymentStatusAtTime: 'partial', transactionReference: 'UTR-NOV-2044', notes: 'Partial Nov 2026 rent', createdAt: '2026-11-07T11:30:00Z' }
    ],
    pgBills: [
      {
        id: 'pgbill-demo-1', billNumber: 'PGB-202611-0001', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', pgName: 'Shree Krishna PG',
        roomId: 'pgr-101', roomNumber: '101', bedId: 'pgb-1', bedNumber: 'Bed 1',
        pgTenantId: 'pgt-1', tenantName: 'Rahul Sharma', tenantMobile: '9876543210', tenantEmail: 'rahul.sharma@gmail.com',
        sharingType: 'Single', foodPreference: 'Without Food', applicableMonthlyRent: 7000, rentConfigReference: 'pg-demo-krishna:single:v1',
        billingMonth: '2026-11', billDate: '2026-11-01', dueDate: '2026-11-10',
        currentRent: 7000, previousDue: 0, totalPayable: 7000, paidAmount: 7000, remainingAmount: 0, paymentStatus: 'paid',
        status: 'active', createdAt: '2026-11-01T09:00:00Z', updatedAt: '2026-11-05T10:00:00Z'
      },
      {
        id: 'pgbill-demo-2', billNumber: 'PGB-202611-0002', ownerId: 'demo-user-1', pgId: 'pg-demo-krishna', pgName: 'Shree Krishna PG',
        roomId: 'pgr-102', roomNumber: '102', bedId: 'pgb-2', bedNumber: 'Bed 1',
        pgTenantId: 'pgt-2', tenantName: 'Priya Kumari', tenantMobile: '9822211002', tenantEmail: 'priya.kumari@gmail.com',
        sharingType: 'Double', foodPreference: 'With Food', applicableMonthlyRent: 7500, rentConfigReference: 'pg-demo-krishna:double:v1',
        billingMonth: '2026-11', billDate: '2026-11-01', dueDate: '2026-11-10',
        currentRent: 7500, previousDue: 0, totalPayable: 7500, paidAmount: 4500, remainingAmount: 3000, paymentStatus: 'partial',
        status: 'active', createdAt: '2026-11-01T09:05:00Z', updatedAt: '2026-11-07T11:30:00Z'
      }
    ],
    pgSettings: {
      businessName: 'Shree Krishna PG Group',
      phone: '+91 98765 43210',
      address: 'Sector 22, Noida, UP 201301',
      upiId: 'rentora.pg@upi',
      paymentInstructions: 'Please pay PG monthly rent by the 5th of every month.',
      noticePeriodDays: 30
    },
    pgTransfers: [],
    pgAdvanceCredits: [],
    pgTransferAdjustments: [],
    pgFinancialLedger: [],
    pgVacates: []
  };

  const pgState = {
    pgProperties: [],
    activePgProperty: null,
    pgRooms: [],
    pgBeds: [],
    pgTenants: [],
    pgPayments: [],
    pgBills: [],
    pgTransfers: [],
    pgAdvanceCredits: [],
    pgTransferAdjustments: [],
    pgFinancialLedger: [],
    pgVacates: [],
    linkedUsers: [],
    legacyTenants: [],
    legacyBills: [],
    legacyPayments: [],
    legacyProperties: [],
    legacyUnits: [],
    _demoTempCredVault: {},
    pgSettings: null,
    activeRoute: 'dashboard',
    loading: false,
    unsubscribers: [],
    ownerProfile: null
  };
  const _pendingRoomCreateKeys = new Set();

  function getDb() {
    return window.fbDb || null;
  }

  function getAuthUser() {
    if (window.__rentoraState && window.__rentoraState.currentUser) {
      return window.__rentoraState.currentUser;
    }
    return null;
  }

  function isDemo() {
    return Boolean(window.__rentoraState && window.__rentoraState.isDemoMode);
  }

  function notifyRender() {
    if (typeof window.renderPgDashboard === 'function') {
      window.renderPgDashboard();
    }
  }

  function detachPgListeners() {
    pgState.unsubscribers.forEach(unsub => {
      try { if (typeof unsub === 'function') unsub(); } catch (_) {}
    });
    pgState.unsubscribers = [];
  }

  function clearPgData() {
    detachPgListeners();
    pgState.pgProperties = [];
    pgState.activePgProperty = null;
    pgState.pgRooms = [];
    pgState.pgBeds = [];
    pgState.pgTenants = [];
    pgState.pgPayments = [];
    pgState.pgBills = [];
    pgState.pgTransfers = [];
    pgState.pgAdvanceCredits = [];
    pgState.pgTransferAdjustments = [];
    pgState.pgFinancialLedger = [];
    pgState.pgVacates = [];
    pgState.linkedUsers = [];
    pgState.legacyTenants = [];
    pgState.legacyBills = [];
    pgState.legacyPayments = [];
    pgState.legacyProperties = [];
    pgState.legacyUnits = [];
    pgState._demoTempCredVault = {};
    pgState.pgSettings = null;
    pgState.ownerProfile = null;
    notifyRender();
  }

  function loadPgDemoData() {
    detachPgListeners();
    pgState.pgProperties = PG_DEMO_FIXTURES.pgProperties.map(p => ({ ...p }));
    pgState.activePgProperty = pgState.pgProperties[0] || null;
    pgState.pgRooms = PG_DEMO_FIXTURES.pgRooms.map(r => ({ ...r }));
    pgState.pgBeds = PG_DEMO_FIXTURES.pgBeds.map(b => ({ ...b }));
    pgState.pgTenants = PG_DEMO_FIXTURES.pgTenants.map(t => ({ ...t }));
    pgState.pgPayments = PG_DEMO_FIXTURES.pgPayments.map(p => ({ ...p }));
    pgState.pgBills = PG_DEMO_FIXTURES.pgBills.map(b => ({ ...b }));
    pgState.pgTransfers = [];
    pgState.pgAdvanceCredits = [];
    pgState.pgTransferAdjustments = [];
    pgState.pgFinancialLedger = [];
    pgState.pgVacates = [];
    pgState.linkedUsers = [];
    pgState.legacyTenants = [];
    pgState.legacyBills = [];
    pgState.legacyPayments = [];
    pgState.legacyProperties = [];
    pgState.legacyUnits = [];
    pgState._demoTempCredVault = {
      'pgt-2': 'Rent@9822'
    };
    pgState.pgSettings = { ...PG_DEMO_FIXTURES.pgSettings };
    pgState.ownerProfile = {
      uid: 'demo-user-1',
      name: 'Amit Sharma (Demo)',
      email: 'amit.owner@rentora.in',
      businessType: 'both',
      businessTypes: ['property', 'pg'],
      defaultBusiness: 'pg'
    };
    notifyRender();
  }

  function syncPgFromFirestore(ownerId) {
    const fbDb = getDb();
    if (!fbDb || !ownerId) return;
    detachPgListeners();

    pgState.loading = true;

    const unsubProps = fbDb.collection('pg_properties')
      .where('ownerId', '==', ownerId)
      .onSnapshot(snapshot => {
        pgState.pgProperties = snapshot.docs
          .map(doc => ({ id: doc.id, ...doc.data() }))
          .filter(p => !p.isDeleted)
          .sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));

        if (pgState.pgProperties.length > 0) {
          const savedPgId = localStorage.getItem(`rentora_active_pg_${ownerId}`);
          if (pgState.activePgProperty && pgState.pgProperties.some(p => p.id === pgState.activePgProperty.id)) {
            pgState.activePgProperty = pgState.pgProperties.find(p => p.id === pgState.activePgProperty.id);
          } else if (savedPgId && pgState.pgProperties.some(p => p.id === savedPgId)) {
            pgState.activePgProperty = pgState.pgProperties.find(p => p.id === savedPgId);
          } else {
            pgState.activePgProperty = pgState.pgProperties[0];
          }
        } else {
          pgState.activePgProperty = null;
        }
        pgState.loading = false;
        notifyRender();
      }, err => {
        console.warn('PG properties sync notice:', err.message);
        pgState.loading = false;
        notifyRender();
      });

    const unsubRooms = fbDb.collection('pg_rooms')
      .where('ownerId', '==', ownerId)
      .onSnapshot(snapshot => {
        pgState.pgRooms = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        notifyRender();
      }, err => console.warn('PG rooms sync notice:', err.message));

    const unsubBeds = fbDb.collection('pg_beds')
      .where('ownerId', '==', ownerId)
      .onSnapshot(snapshot => {
        pgState.pgBeds = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        notifyRender();
      }, err => console.warn('PG beds sync notice:', err.message));

    const unsubTenants = fbDb.collection('pg_tenants')
      .where('ownerId', '==', ownerId)
      .onSnapshot(snapshot => {
        pgState.pgTenants = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        notifyRender();
      }, err => console.warn('PG tenants sync notice:', err.message));

    const unsubPayments = fbDb.collection('pg_payments')
      .where('ownerId', '==', ownerId)
      .onSnapshot(snapshot => {
        pgState.pgPayments = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        notifyRender();
      }, err => console.warn('PG payments sync notice:', err.message));

    const unsubBills = fbDb.collection('pg_bills')
      .where('ownerId', '==', ownerId)
      .onSnapshot(snapshot => {
        pgState.pgBills = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        notifyRender();
      }, err => console.warn('PG bills sync notice:', err.message));

    const unsubSettings = fbDb.collection('pg_settings').doc(ownerId)
      .onSnapshot(doc => {
        pgState.pgSettings = doc.exists ? { id: doc.id, ...doc.data() } : null;
        notifyRender();
      }, err => console.warn('PG settings sync notice:', err.message));

    const unsubTransfers = fbDb.collection('pg_transfers')
      .where('ownerId', '==', ownerId)
      .onSnapshot(snapshot => {
        pgState.pgTransfers = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        notifyRender();
      }, err => console.warn('PG transfers sync notice:', err.message));

    const unsubCredits = fbDb.collection('pg_advance_credits')
      .where('ownerId', '==', ownerId)
      .onSnapshot(snapshot => {
        pgState.pgAdvanceCredits = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        notifyRender();
      }, err => console.warn('PG advance credits sync notice:', err.message));

    const unsubLedger = fbDb.collection('pg_financial_ledger')
      .where('ownerId', '==', ownerId)
      .onSnapshot(snapshot => {
        pgState.pgFinancialLedger = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        notifyRender();
      }, err => console.warn('PG financial ledger sync notice:', err.message));

    const unsubAdj = fbDb.collection('pg_transfer_adjustments')
      .where('ownerId', '==', ownerId)
      .onSnapshot(snapshot => {
        pgState.pgTransferAdjustments = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        notifyRender();
      }, err => console.warn('PG transfer adjustments sync notice:', err.message));

    const unsubVacates = fbDb.collection('pg_vacates')
      .where('ownerId', '==', ownerId)
      .onSnapshot(snapshot => {
        pgState.pgVacates = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        notifyRender();
      }, err => console.warn('PG vacates sync notice:', err.message));

    // Read-only owner-scoped hydration from Tenant/Landlord collections so linked PG accounts show complete profiles & history
    const unsubUsers = fbDb.collection('users')
      .where('ownerId', '==', ownerId)
      .onSnapshot(snapshot => {
        pgState.linkedUsers = snapshot.docs.map(doc => ({ id: doc.id, uid: doc.id, ...doc.data() }));
        notifyRender();
      }, err => console.warn('PG linked users sync notice:', err.message));

    const unsubLegacyTenants = fbDb.collection('tenants')
      .where('ownerId', '==', ownerId)
      .onSnapshot(snapshot => {
        pgState.legacyTenants = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        notifyRender();
      }, err => console.warn('PG linked tenants sync notice:', err.message));

    const unsubLegacyProps = fbDb.collection('properties')
      .where('ownerId', '==', ownerId)
      .onSnapshot(snapshot => {
        pgState.legacyProperties = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      }, err => console.warn('PG linked properties sync notice:', err.message));

    const unsubLegacyUnits = fbDb.collection('units')
      .where('ownerId', '==', ownerId)
      .onSnapshot(snapshot => {
        pgState.legacyUnits = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      }, err => console.warn('PG linked units sync notice:', err.message));

    const unsubLegacyBills = fbDb.collection('bills')
      .where('ownerId', '==', ownerId)
      .onSnapshot(snapshot => {
        pgState.legacyBills = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        notifyRender();
      }, err => console.warn('PG linked bills sync notice:', err.message));

    const unsubLegacyPayments = fbDb.collection('payments')
      .where('ownerId', '==', ownerId)
      .onSnapshot(snapshot => {
        pgState.legacyPayments = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        notifyRender();
      }, err => console.warn('PG linked payments sync notice:', err.message));

    pgState.unsubscribers.push(
      unsubProps, unsubRooms, unsubBeds, unsubTenants, unsubPayments, unsubBills,
      unsubSettings, unsubTransfers, unsubCredits, unsubLedger, unsubAdj, unsubVacates,
      unsubUsers, unsubLegacyTenants, unsubLegacyProps, unsubLegacyUnits, unsubLegacyBills, unsubLegacyPayments
    );
  }

  function switchActivePgProperty(pgId) {
    const found = pgState.pgProperties.find(p => p.id === pgId);
    if (!found) return null;
    pgState.activePgProperty = found;
    const user = getAuthUser();
    if (user && user.uid) {
      try {
        localStorage.setItem(`rentora_active_pg_${user.uid}`, found.id);
      } catch (_) {}
    }
    notifyRender();
    return found;
  }

  function normalizeFoodAvailability(val) {
    const raw = String(val || 'With Food').trim().toLowerCase();
    if (raw === 'both' || raw === 'with & without food') return 'Both';
    if (raw === 'without food' || raw === 'without_food') return 'Without Food';
    return 'With Food';
  }

  function getAllowedFoodPreferences(pg) {
    const avail = normalizeFoodAvailability(pg && pg.foodAvailability);
    if (avail === 'Both') return ['With Food', 'Without Food'];
    if (avail === 'Without Food') return ['Without Food'];
    return ['With Food'];
  }

  function buildDefaultSharingConfigsSeed(baseRent) {
    const base = Number.isFinite(Number(baseRent)) && Number(baseRent) >= 0 ? Number(baseRent) : 0;
    return [
      { id: 'single', sharingName: 'Single', bedCount: 1, withFoodRent: base, withoutFoodRent: base },
      { id: 'double', sharingName: 'Double', bedCount: 2, withFoodRent: base, withoutFoodRent: base },
      { id: 'triple', sharingName: 'Triple', bedCount: 3, withFoodRent: base, withoutFoodRent: base }
    ];
  }

  function normalizePgSharingConfigs(rawConfigs) {
    if (!Array.isArray(rawConfigs)) return [];
    const seenNames = new Set();
    const seenIds = new Set();
    const cleaned = [];

    rawConfigs.forEach((cfg, idx) => {
      if (!cfg) return;
      const sharingName = String(cfg.sharingName || cfg.name || '').trim();
      const bedCount = parseInt(cfg.bedCount ?? cfg.totalBeds, 10);
      const withFoodRent = Number(cfg.withFoodRent ?? 0);
      const withoutFoodRent = Number(cfg.withoutFoodRent ?? 0);

      if (!sharingName) {
        throw new Error(`Sharing configuration row #${idx + 1} requires a Sharing Name.`);
      }
      if (!Number.isFinite(bedCount) || bedCount < 1) {
        throw new Error(`Sharing configuration "${sharingName}" requires Bed Count >= 1.`);
      }
      if (!Number.isFinite(withFoodRent) || withFoodRent < 0) {
        throw new Error(`With Food Monthly Rent for "${sharingName}" must be ₹0 or greater.`);
      }
      if (!Number.isFinite(withoutFoodRent) || withoutFoodRent < 0) {
        throw new Error(`Without Food Monthly Rent for "${sharingName}" must be ₹0 or greater.`);
      }

      const nameKey = normalizeKey(sharingName);
      if (seenNames.has(nameKey)) {
        throw new Error(`Duplicate sharing configuration name "${sharingName}".`);
      }
      seenNames.add(nameKey);

      let id = String(cfg.id || '').trim();
      if (!id) {
        const slug = nameKey.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
        id = slug || `share_${bedCount}_${idx + 1}`;
      }
      if (seenIds.has(id)) {
        id = `${id}_${idx + 1}`;
      }
      seenIds.add(id);

      cleaned.push({
        id,
        sharingName,
        bedCount,
        withFoodRent,
        withoutFoodRent
      });
    });

    return cleaned.sort((a, b) => a.bedCount - b.bedCount || a.sharingName.localeCompare(b.sharingName));
  }

  function getPgSharingConfigs(pg) {
    if (pg && Array.isArray(pg.sharingConfigs) && pg.sharingConfigs.length > 0) {
      return pg.sharingConfigs.map(c => ({ ...c }));
    }
    if (!pg) return [];
    // Backward-compatible read-only derivation for legacy PGs without sharingConfigs
    const pgRooms = pgState.pgRooms.filter(r => r.pgId === pg.id);
    if (pgRooms.length === 0) return buildDefaultSharingConfigsSeed(0);
    const derivedMap = new Map();
    pgRooms.forEach(r => {
      const beds = Math.max(1, Number(r.totalBeds) || 1);
      const label = r.sharingName || (beds === 1 ? 'Single' : beds === 2 ? 'Double' : beds === 3 ? 'Triple' : `${beds} Sharing`);
      const key = `${normalizeKey(label)}_${beds}`;
      if (!derivedMap.has(key)) {
        const fallbackRent = Number(r.defaultBedRent || 0);
        derivedMap.set(key, {
          id: r.sharingConfigId || label.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
          sharingName: label,
          bedCount: beds,
          withFoodRent: fallbackRent,
          withoutFoodRent: fallbackRent,
          isLegacyDerived: true
        });
      }
    });
    return Array.from(derivedMap.values()).sort((a, b) => a.bedCount - b.bedCount);
  }

  function doesRoomOrTenantReferenceSharing(pgId, removedCfg) {
    const rooms = pgState.pgRooms.filter(r => r.pgId === pgId);
    const activeTenants = pgState.pgTenants.filter(t => t.pgId === pgId && (t.status === 'active' || !t.status));

    const matchConfig = (item) => {
      if (!item) return false;
      if (item.sharingConfigId && item.sharingConfigId === removedCfg.id) return true;
      const itemName = normalizeKey(item.sharingName || item.sharingType);
      const cfgName = normalizeKey(removedCfg.sharingName);
      if (itemName && itemName === cfgName) return true;
      if (Number(item.totalBeds) === Number(removedCfg.bedCount) && Number(removedCfg.bedCount) > 0) {
        const standard = normalizeKey(removedCfg.bedCount === 1 ? 'Single' : removedCfg.bedCount === 2 ? 'Double' : removedCfg.bedCount === 3 ? 'Triple' : `${removedCfg.bedCount} Sharing`);
        return itemName === standard || itemName === 'custom';
      }
      return false;
    };

    const usedByTenant = activeTenants.find(t => {
      if (t.sharingConfigId && t.sharingConfigId === removedCfg.id) return true;
      if (normalizeKey(t.sharingType) === normalizeKey(removedCfg.sharingName)) return true;
      const parentRoom = rooms.find(r => r.id === t.roomId);
      return matchConfig(parentRoom);
    });
    if (usedByTenant) {
      return `Cannot remove sharing configuration "${removedCfg.sharingName}" because active tenant "${usedByTenant.name}" is allocated under it.`;
    }

    const occupiedRoom = rooms.find(r => {
      if (!matchConfig(r)) return false;
      const rBeds = pgState.pgBeds.filter(b => b.roomId === r.id);
      return rBeds.some(isBedOccupied);
    });
    if (occupiedRoom) {
      return `Cannot remove sharing configuration "${removedCfg.sharingName}" because occupied Room ${occupiedRoom.roomNumber} references it.`;
    }

    return null;
  }

  function findMatchingSharingConfig(pg, room, preferredConfigId) {
    if (!pg) return null;
    const hasExplicitConfigs = Array.isArray(pg.sharingConfigs) && pg.sharingConfigs.length > 0;
    if (!hasExplicitConfigs) return null;

    const list = pg.sharingConfigs;
    if (preferredConfigId) {
      const byHint = list.find(c => c.id === preferredConfigId);
      if (byHint) return byHint;
    }
    if (room && room.sharingConfigId) {
      const byRoomCfg = list.find(c => c.id === room.sharingConfigId);
      if (byRoomCfg) return byRoomCfg;
    }
    if (room) {
      const roomName = normalizeKey(room.sharingName || room.sharingType);
      const byName = list.find(c => normalizeKey(c.sharingName) === roomName);
      if (byName) return byName;

      const roomBeds = pgState.pgBeds.filter(b => b.roomId === room.id).length || Number(room.totalBeds || 0);
      const byBeds = list.find(c => Number(c.bedCount) === roomBeds);
      if (byBeds) return byBeds;
    }
    return null;
  }

  function resolveApplicableTenantRent(pg, room, bed, foodPreference, preferredConfigId) {
    if (!pg || !room) throw new Error('PG property and room are required to calculate rent.');
    const allowedFoods = getAllowedFoodPreferences(pg);
    const normalizedFood = String(foodPreference || allowedFoods[0] || 'With Food').trim();
    const matchedAllowed = allowedFoods.find(f => normalizeKey(f) === normalizeKey(normalizedFood));
    if (!matchedAllowed) {
      throw new Error(`Food preference "${normalizedFood}" is disabled by ${pg.name}. Allowed: ${allowedFoods.join(', ')}.`);
    }

    const roomBedsCount = pgState.pgBeds.filter(b => b.roomId === room.id).length || Number(room.totalBeds || 1);
    const cfg = findMatchingSharingConfig(pg, room, preferredConfigId);
    const fallbackSharingLabel = room.sharingName || (room.sharingType === 'Custom' ? `${roomBedsCount} Sharing` : (room.sharingType || 'Double'));

    if (cfg) {
      const rent = matchedAllowed === 'With Food' ? Number(cfg.withFoodRent || 0) : Number(cfg.withoutFoodRent || 0);
      const version = Number(pg.rentConfigVersion || 1);
      return {
        foodPreference: matchedAllowed,
        monthlyRent: rent,
        applicableMonthlyRent: rent,
        sharingConfigId: cfg.id,
        sharingName: cfg.sharingName,
        sharingType: cfg.sharingName,
        rentConfigVersion: version,
        rentConfigReference: `${pg.id}:${cfg.id}:v${version}`,
        isLegacyFallback: false
      };
    }

    // Backward-compatible legacy fallback if PG has no sharingConfigs defined
    const legacyRent = Number((bed && bed.monthlyRent !== undefined) ? bed.monthlyRent : (room.defaultBedRent || 0));
    return {
      foodPreference: matchedAllowed,
      monthlyRent: legacyRent,
      applicableMonthlyRent: legacyRent,
      sharingConfigId: room.sharingConfigId || null,
      sharingName: fallbackSharingLabel,
      sharingType: fallbackSharingLabel,
      rentConfigVersion: Number(pg.rentConfigVersion || 0),
      rentConfigReference: `${pg.id}:legacy_v${Number(pg.rentConfigVersion || 0)}`,
      isLegacyFallback: true
    };
  }

  async function createPgProperty(payload) {
    const name = String(payload.name || '').trim();
    const address = String(payload.address || '').trim();
    const pgType = payload.pgType || 'Co-living';
    const totalFloors = Math.max(1, parseInt(payload.totalFloors, 10) || 1);
    const totalRooms = Math.max(1, parseInt(payload.totalRooms, 10) || 1);
    const foodAvailability = normalizeFoodAvailability(payload.foodAvailability || 'With Food');
    const sharingConfigs = Array.isArray(payload.sharingConfigs)
      ? normalizePgSharingConfigs(payload.sharingConfigs)
      : [];

    if (!name) throw new Error('PG Name is required.');
    if (!address) throw new Error('Complete Address is required.');

    const user = getAuthUser();
    const ownerId = user ? user.uid : 'demo-user-1';
    const now = new Date().toISOString();

    const docData = {
      ownerId,
      name,
      address,
      pgType,
      totalFloors,
      totalRooms,
      foodAvailability,
      sharingConfigs,
      rentConfigVersion: 1,
      rentConfigUpdatedAt: now,
      status: 'active',
      isDeleted: false,
      createdAt: now,
      updatedAt: now
    };

    const fbDb = getDb();
    if (user && !isDemo() && fbDb) {
      const ref = await fbDb.collection('pg_properties').add(docData);
      const created = { id: ref.id, ...docData };
      // Ensure listener or immediate active state reflects new PG
      if (!pgState.pgProperties.some(p => p.id === ref.id)) {
        pgState.pgProperties.push(created);
      }
      pgState.activePgProperty = created;
      try { localStorage.setItem(`rentora_active_pg_${ownerId}`, created.id); } catch (_) {}
      notifyRender();
      return created;
    }

    const demoCreated = { id: `pg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, ...docData };
    pgState.pgProperties.push(demoCreated);
    pgState.activePgProperty = demoCreated;
    notifyRender();
    return demoCreated;
  }

  async function updatePgProperty(pgId, updates) {
    const idx = pgState.pgProperties.findIndex(p => p.id === pgId);
    if (idx === -1) throw new Error('PG property not found.');
    const existing = pgState.pgProperties[idx];

    const foodAvailability = updates.foodAvailability !== undefined
      ? normalizeFoodAvailability(updates.foodAvailability)
      : normalizeFoodAvailability(existing.foodAvailability);

    let nextSharingConfigs = Array.isArray(existing.sharingConfigs) ? existing.sharingConfigs : [];
    let configChanged = updates.foodAvailability !== undefined && foodAvailability !== existing.foodAvailability;

    if (Array.isArray(updates.sharingConfigs)) {
      nextSharingConfigs = normalizePgSharingConfigs(updates.sharingConfigs);
      // Safe deletion check for any sharing config removed from PG
      const nextIds = new Set(nextSharingConfigs.map(c => c.id));
      const existingCfgs = Array.isArray(existing.sharingConfigs) ? existing.sharingConfigs : [];
      for (const oldCfg of existingCfgs) {
        if (!nextIds.has(oldCfg.id)) {
          const refErr = doesRoomOrTenantReferenceSharing(pgId, oldCfg);
          if (refErr) throw new Error(refErr);
        }
      }
      configChanged = true;
    }

    const now = new Date().toISOString();
    const nextVersion = configChanged
      ? (Number(existing.rentConfigVersion || 1) + 1)
      : Number(existing.rentConfigVersion || 1);

    const cleanUpdates = {
      name: String(updates.name ?? existing.name ?? '').trim(),
      address: String(updates.address ?? existing.address ?? '').trim(),
      pgType: updates.pgType || existing.pgType || 'Co-living',
      totalFloors: Math.max(1, parseInt(updates.totalFloors ?? existing.totalFloors, 10) || 1),
      totalRooms: Math.max(1, parseInt(updates.totalRooms ?? existing.totalRooms, 10) || 1),
      foodAvailability,
      sharingConfigs: nextSharingConfigs,
      rentConfigVersion: nextVersion,
      rentConfigUpdatedAt: configChanged ? now : (existing.rentConfigUpdatedAt || existing.updatedAt || now),
      updatedAt: now
    };

    if (!cleanUpdates.name) throw new Error('PG Name is required.');
    if (!cleanUpdates.address) throw new Error('Complete Address is required.');

    // Historical Rent Protection: NEVER alter existing pg_tenants or pg_payments when PG rent config changes!
    const user = getAuthUser();
    const fbDb = getDb();
    if (user && !isDemo() && fbDb) {
      await fbDb.collection('pg_properties').doc(pgId).update(cleanUpdates);
    }

    pgState.pgProperties[idx] = { ...existing, ...cleanUpdates };
    if (pgState.activePgProperty && pgState.activePgProperty.id === pgId) {
      pgState.activePgProperty = pgState.pgProperties[idx];
    }
    notifyRender();
    return pgState.pgProperties[idx];
  }

  async function deletePgProperty(pgId) {
    const idx = pgState.pgProperties.findIndex(p => p.id === pgId);
    if (idx === -1) return;

    const user = getAuthUser();
    const fbDb = getDb();
    if (user && !isDemo() && fbDb) {
      await fbDb.collection('pg_properties').doc(pgId).update({
        isDeleted: true,
        updatedAt: new Date().toISOString()
      });
    }

    pgState.pgProperties.splice(idx, 1);
    if (pgState.activePgProperty && pgState.activePgProperty.id === pgId) {
      pgState.activePgProperty = pgState.pgProperties[0] || null;
    }
    notifyRender();
  }

  async function savePgSettings(settingsPayload) {
    const user = getAuthUser();
    const ownerId = user ? user.uid : 'demo-user-1';
    const data = {
      ownerId,
      businessName: String(settingsPayload.businessName || '').trim(),
      phone: String(settingsPayload.phone || '').trim(),
      address: String(settingsPayload.address || '').trim(),
      upiId: String(settingsPayload.upiId || '').trim(),
      paymentInstructions: String(settingsPayload.paymentInstructions || '').trim(),
      noticePeriodDays: Math.max(0, parseInt(settingsPayload.noticePeriodDays, 10) || 30),
      updatedAt: new Date().toISOString()
    };

    const fbDb = getDb();
    if (user && !isDemo() && fbDb) {
      await fbDb.collection('pg_settings').doc(ownerId).set(data, { merge: true });
    }
    pgState.pgSettings = data;
    notifyRender();
    return data;
  }

  function normalizeKey(val) {
    return String(val == null ? '' : val).trim().toLowerCase();
  }

  function normalizeFloorKey(val) {
    return String(val == null || String(val).trim() === '' ? '1st Floor' : val)
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
  }

  function sanitizeDocKeyPart(val) {
    return String(val || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_').slice(0, 64) || 'x';
  }

  function resolveSharingConfig(sharingType, customBedCount) {
    const raw = String(sharingType || 'Single').trim();
    const lower = raw.toLowerCase();
    if (lower === 'single') {
      return { sharingType: 'Single', customSharingCount: null, totalBeds: 1 };
    }
    if (lower === 'double') {
      return { sharingType: 'Double', customSharingCount: null, totalBeds: 2 };
    }
    if (lower === 'triple') {
      return { sharingType: 'Triple', customSharingCount: null, totalBeds: 3 };
    }
    const count = parseInt(customBedCount, 10);
    if (!Number.isFinite(count) || count < 1) {
      throw new Error('Custom Sharing bed count must be at least 1.');
    }
    return { sharingType: 'Custom', customSharingCount: count, totalBeds: count };
  }

  function inferSharingFromBedCount(count, currentType) {
    if (count === 1) return { sharingType: 'Single', customSharingCount: null };
    if (count === 2) return { sharingType: 'Double', customSharingCount: null };
    if (count === 3) return { sharingType: 'Triple', customSharingCount: null };
    return { sharingType: 'Custom', customSharingCount: count };
  }

  function generateNextBedNumber(existingBeds) {
    const used = new Set(existingBeds.map(b => normalizeKey(b.bedNumber)));
    let idx = 1;
    while (used.has(normalizeKey(`Bed ${idx}`))) {
      idx += 1;
    }
    return `Bed ${idx}`;
  }

  function isBedOccupied(bed) {
    return Boolean(bed && (bed.status === 'occupied' || bed.currentTenantId));
  }

  async function createPgRoomWithBeds(payload) {
    const pgId = payload.pgId || getActivePgId();
    const pg = pgState.pgProperties.find(p => p.id === pgId);
    if (!pg) throw new Error('Please select or create a PG property first.');

    const roomNumber = String(payload.roomNumber || '').trim();
    const floor = String(payload.floor || '').trim() || '1st Floor';
    const defaultBedRent = Number(payload.defaultBedRent);
    const status = payload.status === 'inactive' ? 'inactive' : 'active';

    if (!roomNumber) throw new Error('Room Number is required.');
    if (Number.isNaN(defaultBedRent) || defaultBedRent < 0) {
      throw new Error('Default Monthly Rent Per Bed must be 0 or greater.');
    }

    const sharingCfg = resolveSharingConfig(payload.sharingType, payload.customSharingCount ?? payload.totalBeds);
    const user = getAuthUser();
    const ownerId = user ? user.uid : 'demo-user-1';
    const floorKey = normalizeFloorKey(floor);
    const roomKey = normalizeKey(roomNumber);
    const lockKey = `${pgId}::${floorKey}::${roomKey}`;

    if (_pendingRoomCreateKeys.has(lockKey)) {
      throw new Error(`Room "${roomNumber}" (${floor}) creation is already in progress.`);
    }

    // Safety Rule: Prevent duplicate room numbers within the same PG and floor
    // (Allows the same room number on different floors cleanly)
    const dupRoom = pgState.pgRooms.find(
      r => r.pgId === pgId &&
        normalizeKey(r.roomNumber) === roomKey &&
        normalizeFloorKey(r.floor) === floorKey
    );
    if (dupRoom) {
      throw new Error(`Room number "${roomNumber}" already exists on ${dupRoom.floor || floor} in ${pg.name}.`);
    }

    const fbDb = getDb();
    let createdRoom;
    const createdBeds = [];
    const now = new Date().toISOString();

    const roomData = {
      ownerId,
      pgId,
      roomNumber,
      floor,
      sharingType: sharingCfg.sharingType,
      sharingConfigId: payload.sharingConfigId || null,
      sharingName: payload.sharingName ? String(payload.sharingName).trim() : null,
      customSharingCount: sharingCfg.customSharingCount,
      totalBeds: sharingCfg.totalBeds,
      defaultBedRent,
      status,
      createdAt: now,
      updatedAt: now
    };

    _pendingRoomCreateKeys.add(lockKey);
    try {
      if (user && !isDemo() && fbDb) {
        // Check live Firestore docs too so stale snapshots can never allow duplicate room creation
        const liveSnap = await fbDb.collection('pg_rooms')
          .where('ownerId', '==', ownerId)
          .where('pgId', '==', pgId)
          .get();
        const liveDup = liveSnap.docs.find(d => {
          const rd = d.data() || {};
          return normalizeKey(rd.roomNumber) === roomKey && normalizeFloorKey(rd.floor) === floorKey;
        });
        if (liveDup) {
          throw new Error(`Room number "${roomNumber}" already exists on ${floor} in ${pg.name}.`);
        }

        // Deterministic document ID + single atomic transaction creates room + all beds together
        const deterministicRoomId = `pgr_${sanitizeDocKeyPart(pgId)}_${sanitizeDocKeyPart(floorKey)}_${sanitizeDocKeyPart(roomKey)}`;
        const roomRef = fbDb.collection('pg_rooms').doc(deterministicRoomId);
        const pendingBeds = [];
        for (let i = 1; i <= sharingCfg.totalBeds; i++) {
          const bedRef = fbDb.collection('pg_beds').doc();
          const bedData = {
            ownerId,
            pgId,
            roomId: roomRef.id,
            roomNumber,
            floor,
            bedNumber: `Bed ${i}`,
            monthlyRent: defaultBedRent,
            status: status === 'inactive' ? 'inactive' : 'vacant',
            currentTenantId: null,
            currentTenantName: null,
            createdAt: now,
            updatedAt: now
          };
          pendingBeds.push({ ref: bedRef, data: bedData });
        }

        await fbDb.runTransaction(async (tx) => {
          const snap = await tx.get(roomRef);
          if (snap.exists) {
            throw new Error(`Room number "${roomNumber}" already exists on ${floor} in ${pg.name}.`);
          }
          tx.set(roomRef, roomData);
          pendingBeds.forEach(item => {
            tx.set(item.ref, item.data);
          });
        });
        createdRoom = { id: roomRef.id, ...roomData };
        pendingBeds.forEach(item => {
          createdBeds.push({ id: item.ref.id, ...item.data });
        });
      } else {
        const dupAgain = pgState.pgRooms.find(
          r => r.pgId === pgId &&
            normalizeKey(r.roomNumber) === roomKey &&
            normalizeFloorKey(r.floor) === floorKey
        );
        if (dupAgain) {
          throw new Error(`Room number "${roomNumber}" already exists on ${floor} in ${pg.name}.`);
        }
        const roomId = `pgr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        createdRoom = { id: roomId, ...roomData };
        pgState.pgRooms.push(createdRoom);
        for (let i = 1; i <= sharingCfg.totalBeds; i++) {
          const bed = {
            id: `pgb_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
            ownerId,
            pgId,
            roomId,
            roomNumber,
            floor,
            bedNumber: `Bed ${i}`,
            monthlyRent: defaultBedRent,
            status: status === 'inactive' ? 'inactive' : 'vacant',
            currentTenantId: null,
            currentTenantName: null,
            createdAt: now,
            updatedAt: now
          };
          pgState.pgBeds.push(bed);
          createdBeds.push(bed);
        }
      }
    } finally {
      _pendingRoomCreateKeys.delete(lockKey);
    }

    // Keep local state synchronized immediately for responsive UI
    if (!pgState.pgRooms.some(r => r.id === createdRoom.id)) {
      pgState.pgRooms.push(createdRoom);
    }
    createdBeds.forEach(b => {
      if (!pgState.pgBeds.some(x => x.id === b.id)) pgState.pgBeds.push(b);
    });

    notifyRender();
    return { room: createdRoom, beds: createdBeds };
  }

  async function updatePgRoomAndSyncBeds(roomId, updates) {
    const roomIdx = pgState.pgRooms.findIndex(r => r.id === roomId);
    if (roomIdx === -1) throw new Error('Room not found.');
    const existingRoom = pgState.pgRooms[roomIdx];
    const pgId = existingRoom.pgId;
    const pg = pgState.pgProperties.find(p => p.id === pgId);

    const roomNumber = String(updates.roomNumber ?? existingRoom.roomNumber).trim();
    const floor = String(updates.floor ?? existingRoom.floor).trim() || '1st Floor';
    const defaultBedRent = updates.defaultBedRent !== undefined
      ? Number(updates.defaultBedRent)
      : Number(existingRoom.defaultBedRent || 0);
    const nextStatus = updates.status === 'inactive' ? 'inactive' : 'active';

    if (!roomNumber) throw new Error('Room Number is required.');
    if (Number.isNaN(defaultBedRent) || defaultBedRent < 0) {
      throw new Error('Default Monthly Rent Per Bed must be 0 or greater.');
    }

    // Safety Rule: Unique room number within the same PG and floor
    const floorKey = normalizeFloorKey(floor);
    const roomKey = normalizeKey(roomNumber);
    const dupRoom = pgState.pgRooms.find(
      r => r.pgId === pgId && r.id !== roomId && normalizeKey(r.roomNumber) === roomKey && normalizeFloorKey(r.floor) === floorKey
    );
    if (dupRoom) {
      throw new Error(`Room number "${roomNumber}" already exists on ${floor} in ${pg ? pg.name : 'this PG'}.`);
    }

    const liveUser = getAuthUser();
    const liveDb = getDb();
    if (liveUser && !isDemo() && liveDb) {
      const existingSnap = await liveDb.collection('pg_rooms')
        .where('ownerId', '==', existingRoom.ownerId || liveUser.uid)
        .where('pgId', '==', pgId)
        .get();
      const liveDup = existingSnap.docs.find(d => {
        if (d.id === roomId) return false;
        const dd = d.data() || {};
        return normalizeKey(dd.roomNumber) === roomKey && normalizeFloorKey(dd.floor) === floorKey;
      });
      if (liveDup) {
        throw new Error(`Room number "${roomNumber}" already exists on ${floor} in ${pg ? pg.name : 'this PG'}.`);
      }
    }

    const sharingCfg = resolveSharingConfig(
      updates.sharingType ?? existingRoom.sharingType,
      updates.customSharingCount ?? updates.totalBeds ?? existingRoom.customSharingCount ?? existingRoom.totalBeds
    );

    const roomBeds = pgState.pgBeds.filter(b => b.pgId === pgId && b.roomId === roomId);
    const occupiedBeds = roomBeds.filter(isBedOccupied);
    const activeRoomTenants = pgState.pgTenants.filter(
      t => t.pgId === pgId && t.roomId === roomId && (t.status === 'active' || !t.status)
    );
    const minRequiredBeds = Math.max(occupiedBeds.length, activeRoomTenants.length);

    // Safety Rule: Never reduce room capacity below occupied bed count
    if (sharingCfg.totalBeds < minRequiredBeds) {
      throw new Error(
        `Cannot reduce Room ${existingRoom.roomNumber} capacity to ${sharingCfg.totalBeds} bed(s) because ${minRequiredBeds} bed(s) are currently occupied.`
      );
    }

    // Safety Rule: Cannot mark a room inactive while beds are occupied
    if (nextStatus === 'inactive' && minRequiredBeds > 0) {
      throw new Error(
        `Cannot set Room ${existingRoom.roomNumber} to Inactive while ${minRequiredBeds} bed(s) are occupied.`
      );
    }

    const currentCount = roomBeds.length;
    const diff = sharingCfg.totalBeds - currentCount;
    let bedsToAdd = [];
    let bedsToRemove = [];

    if (diff > 0) {
      const simulatedExisting = [...roomBeds];
      const now = new Date().toISOString();
      const user = getAuthUser();
      const ownerId = existingRoom.ownerId || (user ? user.uid : 'demo-user-1');

      for (let i = 0; i < diff; i++) {
        const nextNum = generateNextBedNumber(simulatedExisting);
        const newBed = {
          ownerId,
          pgId,
          roomId,
          roomNumber,
          bedNumber: nextNum,
          monthlyRent: defaultBedRent,
          status: nextStatus === 'inactive' ? 'inactive' : 'vacant',
          currentTenantId: null,
          currentTenantName: null,
          createdAt: now,
          updatedAt: now
        };
        simulatedExisting.push(newBed);
        bedsToAdd.push(newBed);
      }
    } else if (diff < 0) {
      const removeCount = Math.abs(diff);
      const removable = roomBeds
        .filter(b => !isBedOccupied(b))
        .slice()
        .sort((a, b) => String(b.bedNumber || '').localeCompare(String(a.bedNumber || ''), undefined, { numeric: true }));

      if (removable.length < removeCount) {
        throw new Error(
          `Cannot reduce Room ${existingRoom.roomNumber} by ${removeCount} bed(s): only ${removable.length} vacant bed(s) are safe to remove.`
        );
      }
      bedsToRemove = removable.slice(0, removeCount);
    }

    const now = new Date().toISOString();
    const roomUpdates = {
      roomNumber,
      floor,
      sharingType: sharingCfg.sharingType,
      sharingConfigId: updates.sharingConfigId !== undefined ? (updates.sharingConfigId || null) : (existingRoom.sharingConfigId || null),
      sharingName: updates.sharingName !== undefined ? (updates.sharingName ? String(updates.sharingName).trim() : null) : (existingRoom.sharingName || null),
      customSharingCount: sharingCfg.customSharingCount,
      totalBeds: sharingCfg.totalBeds,
      defaultBedRent,
      status: nextStatus,
      updatedAt: now
    };

    const user = getAuthUser();
    const fbDb = getDb();
    const removeIds = new Set(bedsToRemove.map(b => b.id));
    const roomNumberChanged = roomNumber !== existingRoom.roomNumber;
    const floorChanged = floor !== (existingRoom.floor || '1st Floor');

    if (user && !isDemo() && fbDb) {
      const batch = fbDb.batch();
      batch.update(fbDb.collection('pg_rooms').doc(roomId), roomUpdates);

      bedsToRemove.forEach(b => {
        batch.delete(fbDb.collection('pg_beds').doc(b.id));
      });

      bedsToAdd.forEach(b => {
        b.floor = floor;
        const ref = fbDb.collection('pg_beds').doc();
        b.id = ref.id;
        batch.set(ref, b);
      });

      if (roomNumberChanged || floorChanged) {
        roomBeds
          .filter(b => !removeIds.has(b.id))
          .forEach(b => {
            batch.update(fbDb.collection('pg_beds').doc(b.id), {
              roomNumber,
              floor,
              updatedAt: now
            });
          });
      }

      await batch.commit();
    } else {
      bedsToAdd.forEach((b, i) => {
        b.floor = floor;
        b.id = `pgb_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`;
      });
    }

    pgState.pgRooms[roomIdx] = { ...existingRoom, ...roomUpdates };
    if (removeIds.size > 0) {
      pgState.pgBeds = pgState.pgBeds.filter(b => !removeIds.has(b.id));
    }
    if (roomNumberChanged || floorChanged) {
      pgState.pgBeds.forEach(b => {
        if (b.roomId === roomId) {
          b.roomNumber = roomNumber;
          b.floor = floor;
        }
      });
    }
    bedsToAdd.forEach(b => {
      if (!pgState.pgBeds.some(x => x.id === b.id)) pgState.pgBeds.push(b);
    });

    notifyRender();
    return {
      room: pgState.pgRooms[roomIdx],
      addedBeds: bedsToAdd.length,
      removedBeds: bedsToRemove.length
    };
  }

  function detectDuplicatePgRooms(pgId) {
    const targetPgId = pgId || getActivePgId();
    const rooms = (pgState.pgRooms || []).filter(r => !targetPgId || r.pgId === targetPgId);
    const groups = new Map();

    rooms.forEach(r => {
      const fk = normalizeFloorKey(r.floor);
      const rk = normalizeKey(r.roomNumber);
      const groupKey = `${r.pgId}::${fk}::${rk}`;
      if (!groups.has(groupKey)) groups.set(groupKey, []);
      groups.get(groupKey).push(r);
    });

    const out = [];
    groups.forEach((list, groupKey) => {
      if (list.length < 2) return;
      const scored = list.map(r => {
        const beds = (pgState.pgBeds || []).filter(b => b.roomId === r.id && b.pgId === r.pgId);
        const occupiedBeds = beds.filter(isBedOccupied);
        const activeTenants = (pgState.pgTenants || []).filter(t => t.roomId === r.id && t.pgId === r.pgId && (t.status === 'active' || !t.status));
        const allTenants = (pgState.pgTenants || []).filter(t => t.roomId === r.id && t.pgId === r.pgId);
        const billsCount = (pgState.pgBills || []).filter(b => b.roomId === r.id && b.pgId === r.pgId).length;
        const paymentsCount = (pgState.pgPayments || []).filter(p => p.roomId === r.id && p.pgId === r.pgId).length;
        const transfersCount = (pgState.pgTransfers || []).filter(tr => tr.fromRoomId === r.id || tr.toRoomId === r.id).length;
        const zeroReferences = occupiedBeds.length === 0 && allTenants.length === 0 && billsCount === 0 && paymentsCount === 0 && transfersCount === 0;
        return {
          room: r,
          beds,
          occupiedCount: occupiedBeds.length,
          vacantCount: beds.filter(b => !isBedOccupied(b)).length,
          activeTenantsCount: activeTenants.length,
          billsCount,
          paymentsCount,
          transfersCount,
          zeroReferences
        };
      }).sort((a, b) => {
        if (b.activeTenantsCount !== a.activeTenantsCount) return b.activeTenantsCount - a.activeTenantsCount;
        if (b.occupiedCount !== a.occupiedCount) return b.occupiedCount - a.occupiedCount;
        const histB = b.billsCount + b.paymentsCount + b.transfersCount;
        const histA = a.billsCount + a.paymentsCount + a.transfersCount;
        if (histB !== histA) return histB - histA;
        if (b.beds.length !== a.beds.length) return b.beds.length - a.beds.length;
        return String(a.room.createdAt || '').localeCompare(String(b.room.createdAt || ''));
      });

      const canonical = scored[0];
      const duplicates = scored.slice(1);
      out.push({
        groupKey,
        pgId: canonical.room.pgId,
        roomNumber: canonical.room.roomNumber,
        floor: canonical.room.floor || '1st Floor',
        canonical,
        duplicates,
        allEntries: scored,
        isSafeAutoClean: duplicates.every(d => d.zeroReferences)
      });
    });
    return out;
  }

  async function mergeDuplicatePgRooms(pgId, options = {}) {
    const groups = detectDuplicatePgRooms(pgId).filter(g => !options.groupKey || g.groupKey === options.groupKey);
    if (groups.length === 0) {
      return { mergedGroups: 0, removedRoomIds: [], migratedBedIds: [], removedEmptyBedIds: [] };
    }

    const user = getAuthUser();
    const fbDb = getDb();
    const now = new Date().toISOString();
    const removedRoomIds = [];
    const migratedBedIds = [];
    const removedEmptyBedIds = [];

    for (const grp of groups) {
      let canonicalEntry = grp.allEntries.find(e => options.canonicalRoomId && e.room.id === options.canonicalRoomId) || grp.canonical;
      const dupEntries = grp.allEntries.filter(e => e.room.id !== canonicalEntry.room.id);
      const canonRoom = canonicalEntry.room;
      const canonBeds = (pgState.pgBeds || []).filter(b => b.roomId === canonRoom.id && b.pgId === canonRoom.pgId).slice();
      const batch = (user && !isDemo() && fbDb) ? fbDb.batch() : null;

      for (const dup of dupEntries) {
        const dupBeds = dup.beds || [];
        for (const b of dupBeds) {
          const isLinkedToRecord = isBedOccupied(b) ||
            (pgState.pgTenants || []).some(t => t.bedId === b.id) ||
            (pgState.pgBills || []).some(bl => bl.bedId === b.id) ||
            (pgState.pgPayments || []).some(pm => pm.bedId === b.id);

          if (!isLinkedToRecord && dup.zeroReferences && options.preserveEmptyDuplicateBeds !== true) {
            if (batch) batch.delete(fbDb.collection('pg_beds').doc(b.id));
            pgState.pgBeds = pgState.pgBeds.filter(x => x.id !== b.id);
            removedEmptyBedIds.push(b.id);
            continue;
          }

          // Migrate legitimate/occupied/referenced bed safely without altering rent or tenant link
          const conflict = canonBeds.some(cb => normalizeKey(cb.bedNumber) === normalizeKey(b.bedNumber));
          const nextBedNumber = conflict ? generateNextBedNumber(canonBeds) : b.bedNumber;
          const bedPatch = {
            roomId: canonRoom.id,
            roomNumber: canonRoom.roomNumber,
            bedNumber: nextBedNumber,
            updatedAt: now
          };
          if (batch) batch.update(fbDb.collection('pg_beds').doc(b.id), bedPatch);
          const bIdx = pgState.pgBeds.findIndex(x => x.id === b.id);
          if (bIdx !== -1) {
            pgState.pgBeds[bIdx] = { ...pgState.pgBeds[bIdx], ...bedPatch };
            canonBeds.push(pgState.pgBeds[bIdx]);
          }
          migratedBedIds.push(b.id);
        }

        // Repoint any tenants, bills, payments, and transfers from duplicate roomId -> canonical roomId cleanly
        const affectedTenants = (pgState.pgTenants || []).filter(t => t.roomId === dup.room.id && t.pgId === dup.room.pgId);
        affectedTenants.forEach(t => {
          const migratedBed = (pgState.pgBeds || []).find(b => b.id === t.bedId);
          const tPatch = {
            roomId: canonRoom.id,
            roomNumber: canonRoom.roomNumber,
            floor: canonRoom.floor || t.floor,
            ...(migratedBed ? { bedNumber: migratedBed.bedNumber } : {}),
            updatedAt: now
          };
          if (batch) batch.update(fbDb.collection('pg_tenants').doc(t.id), tPatch);
          Object.assign(t, tPatch);
        });

        const affectedBills = (pgState.pgBills || []).filter(bl => bl.roomId === dup.room.id && bl.pgId === dup.room.pgId);
        affectedBills.forEach(bl => {
          if (batch) batch.update(fbDb.collection('pg_bills').doc(bl.id), { roomId: canonRoom.id, updatedAt: now });
          bl.roomId = canonRoom.id;
        });

        const affectedPayments = (pgState.pgPayments || []).filter(pm => pm.roomId === dup.room.id && pm.pgId === dup.room.pgId);
        affectedPayments.forEach(pm => {
          if (batch) batch.update(fbDb.collection('pg_payments').doc(pm.id), { roomId: canonRoom.id });
          pm.roomId = canonRoom.id;
        });

        const affectedTransfers = (pgState.pgTransfers || []).filter(tr => tr.fromRoomId === dup.room.id || tr.toRoomId === dup.room.id);
        affectedTransfers.forEach(tr => {
          if (tr.fromRoomId === dup.room.id) tr.fromRoomId = canonRoom.id;
          if (tr.toRoomId === dup.room.id) tr.toRoomId = canonRoom.id;
        });

        // Remove ONLY the emptied redundant room shell
        if (batch) batch.delete(fbDb.collection('pg_rooms').doc(dup.room.id));
        pgState.pgRooms = pgState.pgRooms.filter(r => r.id !== dup.room.id);
        removedRoomIds.push(dup.room.id);
      }

      // Recalculate canonical room totalBeds & sharing cleanly
      const finalCount = canonBeds.length;
      const inferred = inferSharingFromBedCount(finalCount, canonRoom.sharingType);
      const canonPatch = {
        totalBeds: finalCount,
        sharingType: inferred.sharingType,
        customSharingCount: inferred.customSharingCount,
        updatedAt: now
      };
      if (batch) {
        batch.update(fbDb.collection('pg_rooms').doc(canonRoom.id), canonPatch);
        await batch.commit();
      }
      const crIdx = pgState.pgRooms.findIndex(r => r.id === canonRoom.id);
      if (crIdx !== -1) {
        pgState.pgRooms[crIdx] = { ...pgState.pgRooms[crIdx], ...canonPatch };
      }
    }

    notifyRender();
    return {
      mergedGroups: groups.length,
      removedRoomIds,
      migratedBedIds,
      removedEmptyBedIds
    };
  }

  async function deletePgRoom(roomId) {
    const roomIdx = pgState.pgRooms.findIndex(r => r.id === roomId);
    if (roomIdx === -1) throw new Error('Room not found.');
    const room = pgState.pgRooms[roomIdx];

    const roomBeds = pgState.pgBeds.filter(b => b.pgId === room.pgId && b.roomId === roomId);
    const occupiedBeds = roomBeds.filter(isBedOccupied);
    const activeTenants = pgState.pgTenants.filter(
      t => t.pgId === room.pgId && t.roomId === roomId && (t.status === 'active' || !t.status)
    );

    if (occupiedBeds.length > 0 || activeTenants.length > 0) {
      const occCount = Math.max(occupiedBeds.length, activeTenants.length);
      throw new Error(
        `Cannot delete Room ${room.roomNumber} because ${occCount} bed(s) are currently occupied. Vacate all beds before deleting the room.`
      );
    }

    const user = getAuthUser();
    const fbDb = getDb();
    if (user && !isDemo() && fbDb) {
      const batch = fbDb.batch();
      roomBeds.forEach(b => batch.delete(fbDb.collection('pg_beds').doc(b.id)));
      batch.delete(fbDb.collection('pg_rooms').doc(roomId));
      await batch.commit();
    }

    pgState.pgBeds = pgState.pgBeds.filter(b => b.roomId !== roomId);
    pgState.pgRooms.splice(roomIdx, 1);
    notifyRender();
  }

  async function addPgBed(payload) {
    const roomId = payload.roomId;
    const roomIdx = pgState.pgRooms.findIndex(r => r.id === roomId);
    if (roomIdx === -1) throw new Error('Parent room not found.');
    const room = pgState.pgRooms[roomIdx];

    const roomBeds = pgState.pgBeds.filter(b => b.pgId === room.pgId && b.roomId === roomId);
    const bedNumber = String(payload.bedNumber || '').trim() || generateNextBedNumber(roomBeds);
    const monthlyRent = payload.monthlyRent !== undefined ? Number(payload.monthlyRent) : Number(room.defaultBedRent || 0);
    const status = payload.status === 'inactive' ? 'inactive' : 'vacant';

    if (Number.isNaN(monthlyRent) || monthlyRent < 0) {
      throw new Error('Bed Monthly Rent must be 0 or greater.');
    }

    // Safety Rule: Prevent duplicate bed numbers within the same room
    const dupBed = roomBeds.find(b => normalizeKey(b.bedNumber) === normalizeKey(bedNumber));
    if (dupBed) {
      throw new Error(`Bed "${bedNumber}" already exists in Room ${room.roomNumber}.`);
    }

    const user = getAuthUser();
    const ownerId = room.ownerId || (user ? user.uid : 'demo-user-1');
    const now = new Date().toISOString();

    const bedData = {
      ownerId,
      pgId: room.pgId,
      roomId,
      roomNumber: room.roomNumber,
      bedNumber,
      monthlyRent,
      status,
      currentTenantId: null,
      currentTenantName: null,
      createdAt: now,
      updatedAt: now
    };

    const nextCount = roomBeds.length + 1;
    const inferred = inferSharingFromBedCount(nextCount, room.sharingType);
    const roomUpdates = {
      totalBeds: nextCount,
      sharingType: inferred.sharingType,
      customSharingCount: inferred.customSharingCount,
      updatedAt: now
    };

    const fbDb = getDb();
    let createdBed;
    if (user && !isDemo() && fbDb) {
      const ref = await fbDb.collection('pg_beds').add(bedData);
      await fbDb.collection('pg_rooms').doc(roomId).update(roomUpdates);
      createdBed = { id: ref.id, ...bedData };
    } else {
      createdBed = { id: `pgb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, ...bedData };
    }

    if (!pgState.pgBeds.some(b => b.id === createdBed.id)) {
      pgState.pgBeds.push(createdBed);
    }
    pgState.pgRooms[roomIdx] = { ...room, ...roomUpdates };

    notifyRender();
    return createdBed;
  }

  async function updatePgBed(bedId, updates) {
    const bedIdx = pgState.pgBeds.findIndex(b => b.id === bedId);
    if (bedIdx === -1) throw new Error('Bed not found.');
    const existing = pgState.pgBeds[bedIdx];
    const occupied = isBedOccupied(existing);

    const bedNumber = String(updates.bedNumber ?? existing.bedNumber).trim();
    const monthlyRent = updates.monthlyRent !== undefined ? Number(updates.monthlyRent) : Number(existing.monthlyRent || 0);

    if (!bedNumber) throw new Error('Bed Number is required.');
    if (Number.isNaN(monthlyRent) || monthlyRent < 0) {
      throw new Error('Bed Monthly Rent must be 0 or greater.');
    }

    // Safety Rule: Prevent duplicate bed numbers within the same room
    const dupBed = pgState.pgBeds.find(
      b => b.roomId === existing.roomId && b.id !== bedId && normalizeKey(b.bedNumber) === normalizeKey(bedNumber)
    );
    if (dupBed) {
      throw new Error(`Bed "${bedNumber}" already exists in Room ${existing.roomNumber}.`);
    }

    let nextStatus = existing.status || 'vacant';
    if (updates.status !== undefined && updates.status !== existing.status) {
      if (occupied) {
        throw new Error(
          `Cannot change occupancy status of occupied Bed "${existing.bedNumber}". Existing tenant allocation must remain intact.`
        );
      }
      if (updates.status === 'occupied') {
        throw new Error('Beds cannot be marked Occupied manually without tenant onboarding (coming in a later phase).');
      }
      nextStatus = updates.status === 'inactive' ? 'inactive' : 'vacant';
    }

    // Safety Rule: Preserve tenant references unconditionally on occupied beds
    const cleanUpdates = {
      bedNumber,
      monthlyRent,
      status: occupied ? 'occupied' : nextStatus,
      currentTenantId: occupied ? existing.currentTenantId : null,
      currentTenantName: occupied ? existing.currentTenantName : null,
      updatedAt: new Date().toISOString()
    };

    const user = getAuthUser();
    const fbDb = getDb();
    if (user && !isDemo() && fbDb) {
      await fbDb.collection('pg_beds').doc(bedId).update(cleanUpdates);
    }

    pgState.pgBeds[bedIdx] = { ...existing, ...cleanUpdates };
    notifyRender();
    return pgState.pgBeds[bedIdx];
  }

  async function deletePgBed(bedId) {
    const bedIdx = pgState.pgBeds.findIndex(b => b.id === bedId);
    if (bedIdx === -1) throw new Error('Bed not found.');
    const bed = pgState.pgBeds[bedIdx];

    // Safety Rule: Never delete an occupied bed
    if (isBedOccupied(bed)) {
      throw new Error(
        `Cannot delete Bed "${bed.bedNumber}" because it is currently occupied${bed.currentTenantName ? ` by ${bed.currentTenantName}` : ''}.`
      );
    }

    const roomIdx = pgState.pgRooms.findIndex(r => r.id === bed.roomId);
    const remainingRoomBeds = pgState.pgBeds.filter(b => b.roomId === bed.roomId && b.id !== bedId);
    const now = new Date().toISOString();

    let roomUpdates = null;
    if (roomIdx !== -1) {
      const nextCount = remainingRoomBeds.length;
      const inferred = inferSharingFromBedCount(nextCount, pgState.pgRooms[roomIdx].sharingType);
      roomUpdates = {
        totalBeds: nextCount,
        sharingType: nextCount > 0 ? inferred.sharingType : pgState.pgRooms[roomIdx].sharingType,
        customSharingCount: nextCount > 3 ? nextCount : (nextCount === 0 ? pgState.pgRooms[roomIdx].customSharingCount : null),
        updatedAt: now
      };
    }

    const user = getAuthUser();
    const fbDb = getDb();
    if (user && !isDemo() && fbDb) {
      const batch = fbDb.batch();
      batch.delete(fbDb.collection('pg_beds').doc(bedId));
      if (roomIdx !== -1 && roomUpdates) {
        batch.update(fbDb.collection('pg_rooms').doc(bed.roomId), roomUpdates);
      }
      await batch.commit();
    }

    pgState.pgBeds.splice(bedIdx, 1);
    if (roomIdx !== -1 && roomUpdates) {
      pgState.pgRooms[roomIdx] = { ...pgState.pgRooms[roomIdx], ...roomUpdates };
    }
    notifyRender();
  }

  function computeSharingDistribution(pgId) {
    const targetId = pgId || getActivePgId();
    const dist = { Single: 0, Double: 0, Triple: 0, Custom: 0 };
    if (!targetId) return dist;

    pgState.pgRooms
      .filter(r => r.pgId === targetId)
      .forEach(room => {
        const roomBeds = pgState.pgBeds.filter(b => b.pgId === targetId && b.roomId === room.id);
        const count = roomBeds.length > 0 ? roomBeds.length : (Number(room.totalBeds) || 0);
        const type = normalizeSharingType(room.sharingType, count);
        if (dist[type] !== undefined) dist[type] += 1;
        else dist.Custom += 1;
      });

    return dist;
  }

  // =========================================================================
  // PHASE 3: PG TENANT REGISTRATION, AUTH LINKING, PAYMENTS & ALLOCATION
  // =========================================================================
  const ALLOWED_PG_EMAIL_DOMAINS = ['gmail.com', 'yahoo.com', 'zoho.com'];
  const PG_OCCUPATION_SUGGESTIONS = [
    'Student',
    'Business',
    'Teacher',
    'Private Job',
    'Government Job',
    'Farmer',
    'Self Employed',
    'Homemaker',
    'Retired',
    'Other'
  ];

  const ID_PROOF_SPECS = {
    aadhaar: {
      key: 'aadhaar',
      label: 'Aadhaar Card',
      regex: /^\d{12}$/,
      digitsOnly: true,
      uppercase: false,
      placeholder: 'e.g. 123456789012',
      helperText: 'Aadhaar: Exactly 12 digits (digits only), e.g. 123456789012',
      errorMessage: 'Aadhaar number must be exactly 12 digits (numbers only, e.g. 123456789012).'
    },
    pan: {
      key: 'pan',
      label: 'PAN Card',
      regex: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
      digitsOnly: false,
      uppercase: true,
      placeholder: 'e.g. ABCDE1234A',
      helperText: 'PAN: 10 characters — 5 letters, 4 digits, 1 letter (e.g. ABCDE1234A)',
      errorMessage: 'PAN must be 10 characters matching ABCDE1234A (5 uppercase letters + 4 digits + 1 letter).'
    },
    voter: {
      key: 'voter',
      label: 'Voter ID',
      regex: /^[A-Z]{3}[0-9]{7}$/,
      digitsOnly: false,
      uppercase: true,
      placeholder: 'e.g. ABC1234567',
      helperText: 'Voter ID: 10 characters — 3 letters + 7 digits (e.g. ABC1234567)',
      errorMessage: 'Voter ID must be 10 characters matching ABC1234567 (3 uppercase letters + 7 digits).'
    },
    passport: {
      key: 'passport',
      label: 'Indian Passport',
      regex: /^[A-Z][0-9]{7}$/,
      digitsOnly: false,
      uppercase: true,
      placeholder: 'e.g. A1234567',
      helperText: 'Indian Passport: 8 characters — 1 letter + 7 digits (e.g. A1234567)',
      errorMessage: 'Indian Passport must be 8 characters matching A1234567 (1 uppercase letter + 7 digits).'
    },
    other: {
      key: 'other',
      label: 'Other',
      regex: /^.{3,}$/,
      digitsOnly: false,
      uppercase: false,
      placeholder: 'Enter ID number (min 3 characters)',
      helperText: 'Enter valid government or institutional ID proof number',
      errorMessage: 'ID Proof Number must be at least 3 characters.'
    }
  };

  function getIdProofSpec(rawType) {
    const k = normalizeKey(rawType);
    if (k === 'aadhaar card' || k === 'aadhaar') return ID_PROOF_SPECS.aadhaar;
    if (k === 'pan card' || k === 'pan') return ID_PROOF_SPECS.pan;
    if (k === 'voter id' || k === 'voter') return ID_PROOF_SPECS.voter;
    if (k === 'indian passport' || k === 'passport') return ID_PROOF_SPECS.passport;
    if (k === 'other') return ID_PROOF_SPECS.other;
    return null;
  }

  function validateIdProofNumber(rawType, rawNumber) {
    const typeStr = String(rawType == null ? '' : rawType).trim();
    const spec = getIdProofSpec(typeStr);
    if (!spec || normalizeKey(typeStr) === 'none') {
      throw new Error('ID Proof Type is required (Aadhaar Card, PAN Card, Voter ID, Passport, or Other).');
    }
    const rawStr = String(rawNumber == null ? '' : rawNumber).trim();
    if (!rawStr) {
      throw new Error(`${spec.label} Number is required.`);
    }
    // Reject non-digits without silent transformation for Aadhaar; uppercase letters only for PAN/Voter/Passport
    const normalized = spec.uppercase ? rawStr.toUpperCase() : rawStr;
    if (!spec.regex.test(normalized)) {
      throw new Error(spec.errorMessage);
    }
    return {
      idProofType: spec.label === 'Indian Passport' ? 'Passport' : spec.label,
      documentNumber: normalized,
      spec
    };
  }

  function normalizeIndianMobile(raw) {
    const rawStr = String(raw == null ? '' : raw);
    if (!rawStr) {
      throw new Error('Mobile Number is required.');
    }
    if (/[^0-9]/.test(rawStr)) {
      throw new Error('Mobile number must contain digits only (no spaces, alphabets, or special characters).');
    }
    if (rawStr.length !== 10) {
      throw new Error(`Mobile number must contain exactly 10 digits (entered ${rawStr.length}).`);
    }
    return rawStr;
  }

  function validateRequiredEmail(rawEmail) {
    const trimmed = String(rawEmail == null ? '' : rawEmail).trim();
    if (!trimmed) {
      throw new Error('Gmail / Email is required.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      throw new Error('Please enter a valid email address (example: user@gmail.com).');
    }
    const parts = trimmed.split('@');
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      throw new Error('Please enter a valid email address.');
    }
    const domain = parts[1].toLowerCase();
    if (!ALLOWED_PG_EMAIL_DOMAINS.includes(domain)) {
      throw new Error('Only gmail.com, yahoo.com, and zoho.com email addresses are allowed.');
    }
    return trimmed.toLowerCase();
  }

  function validateOptionalEmail(rawEmail) {
    const trimmed = String(rawEmail == null ? '' : rawEmail).trim();
    if (!trimmed) return null;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      throw new Error('Please enter a valid email address.');
    }
    return trimmed.toLowerCase();
  }

  function validatePaymentMethodAndRef(rawMethod, rawRef, receivedAmount, sectionLabel) {
    const raw = String(rawMethod || '').trim();
    const low = raw.toLowerCase();
    const canonicalMap = {
      upi: 'UPI',
      cash: 'Cash',
      'bank transfer': 'Bank Transfer',
      bank_transfer: 'Bank Transfer',
      other: 'Other'
    };
    const paymentMethod = canonicalMap[low];
    if (!paymentMethod) {
      throw new Error(`${sectionLabel}: Please select a valid Payment Method (UPI, Cash, Bank Transfer, or Other).`);
    }

    const amount = Number(receivedAmount || 0);
    if (amount <= 0) {
      // No payment recorded when unpaid (₹0); clear reference
      return { paymentMethod, transactionReference: null };
    }

    if (paymentMethod === 'Cash') {
      return { paymentMethod, transactionReference: null };
    }

    const trimmedRef = String(rawRef == null ? '' : rawRef).trim();
    if (paymentMethod === 'UPI' && !trimmedRef) {
      throw new Error(`${sectionLabel}: Transaction ID / UTR is mandatory for UPI payments.`);
    }
    return {
      paymentMethod,
      transactionReference: trimmedRef || null
    };
  }

  function formatTenantAuthEmail(cleanMobile) {
    const mobile = normalizeIndianMobile(cleanMobile);
    return `${mobile}@tenant.rentora.app`;
  }

  function generateSecureTempPassword() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    let suffix = '';
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(6);
      crypto.getRandomValues(buf);
      for (let i = 0; i < 6; i++) {
        suffix += chars[buf[i] % chars.length];
      }
    } else {
      for (let i = 0; i < 6; i++) {
        suffix += chars[Math.floor(Math.random() * chars.length)];
      }
    }
    return `Rent@${suffix}`;
  }

  function computePaymentSectionState(dueAmount, receivedAmount, requestedStatus) {
    const due = Math.max(0, Number(dueAmount) || 0);
    const received = Math.max(0, Number(receivedAmount) || 0);

    if (received > due) {
      throw new Error(`Amount received (₹${received.toLocaleString('en-IN')}) cannot exceed amount due (₹${due.toLocaleString('en-IN')}).`);
    }

    if (requestedStatus === 'paid' && due > 0 && received < due) {
      throw new Error(`Cannot mark payment as Paid when received (₹${received.toLocaleString('en-IN')}) is less than due (₹${due.toLocaleString('en-IN')}).`);
    }
    if (requestedStatus === 'unpaid' && received > 0) {
      throw new Error('Cannot mark payment as Unpaid when a positive amount was received. Select Partial or Paid.');
    }
    if (requestedStatus === 'partial' && (received <= 0 || received >= due)) {
      throw new Error('Partial status requires received amount to be greater than ₹0 and less than total due.');
    }

    let status = 'unpaid';
    if (due === 0 || received >= due) {
      status = 'paid';
    } else if (received > 0) {
      status = 'partial';
    }

    return {
      due,
      received,
      remaining: Math.max(0, due - received),
      status
    };
  }

  function getFirebaseApiKey() {
    if (typeof window !== 'undefined' && window.fbApp && window.fbApp.options && window.fbApp.options.apiKey) {
      return window.fbApp.options.apiKey;
    }
    return null;
  }

  async function findExistingOwnerTenantUser(fbDb, ownerId, cleanMobile) {
    if (!fbDb || !ownerId || !cleanMobile) return null;
    try {
      const q1 = await fbDb.collection('users')
        .where('ownerId', '==', ownerId)
        .where('phone', '==', cleanMobile)
        .limit(1)
        .get();
      if (!q1.empty) {
        const d = q1.docs[0];
        return { uid: d.id, data: d.data() };
      }
      const q2 = await fbDb.collection('users')
        .where('ownerId', '==', ownerId)
        .where('mobileNumber', '==', cleanMobile)
        .limit(1)
        .get();
      if (!q2.empty) {
        const d = q2.docs[0];
        return { uid: d.id, data: d.data() };
      }
    } catch (_) {
      // Ignore query failures and fall back cleanly
    }
    return null;
  }

  async function createFirebaseTenantAuthUser(cleanMobile, tempPassword) {
    const apiKey = getFirebaseApiKey();
    if (!apiKey) {
      throw new Error('Firebase API key missing for Tenant Account creation.');
    }
    const authEmail = formatTenantAuthEmail(cleanMobile);
    const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: authEmail,
        password: tempPassword,
        returnSecureToken: true
      })
    });
    const data = await res.json();
    if (!res.ok) {
      const code = data && data.error && data.error.message ? data.error.message : 'SIGNUP_FAILED';
      if (code.includes('EMAIL_EXISTS')) {
        const err = new Error(`A Rentora Tenant account for mobile ${cleanMobile} already exists in Firebase Auth.`);
        err.code = 'EMAIL_EXISTS';
        throw err;
      }
      if (code.includes('WEAK_PASSWORD')) {
        throw new Error('Temporary password is too weak. Minimum 6 characters required.');
      }
      throw new Error('Unable to create Tenant App login account. Please try again.');
    }
    return {
      tenantAuthUid: data.localId,
      idToken: data.idToken,
      authEmail
    };
  }

  async function deleteFirebaseAuthUserByToken(idToken) {
    const apiKey = getFirebaseApiKey();
    if (!apiKey || !idToken) return;
    try {
      await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      });
    } catch (_) {}
  }

  async function registerPgTenantWithAllocation(payload) {
    const name = String(payload.name || '').trim();
    if (!name) throw new Error('Tenant Full Name is required.');

    const cleanMobile = normalizeIndianMobile(payload.mobile);
    const email = validateRequiredEmail(payload.email);
    const gender = String(payload.gender || '').trim().toLowerCase();
    if (!['male', 'female', 'other'].includes(gender)) {
      throw new Error('Gender is required (Male, Female, or Other).');
    }

    const occupation = String(payload.occupation || '').trim();
    if (!occupation) throw new Error('Occupation is required.');

    const emergencyContact = String(payload.emergencyContact || '').trim();
    if (!emergencyContact) throw new Error('Emergency Contact is required.');

    const currentAddress = String(payload.currentAddress || '').trim();
    if (!currentAddress) throw new Error('Current Address is required.');

    const rawIdType = String(payload.idProofType || '').trim();
    const idValidated = validateIdProofNumber(rawIdType, payload.documentNumber);
    const idProofType = idValidated.idProofType;
    const documentNumber = idValidated.documentNumber;

    const pgId = payload.pgId;
    const roomId = payload.roomId;
    const bedId = payload.bedId;
    if (!pgId || !roomId || !bedId) {
      throw new Error('Please select PG, Room, and a Vacant Bed.');
    }

    const pg = pgState.pgProperties.find(p => p.id === pgId);
    const room = pgState.pgRooms.find(r => r.id === roomId && r.pgId === pgId);
    const bed = pgState.pgBeds.find(b => b.id === bedId && b.roomId === roomId && b.pgId === pgId);
    if (!pg || !room || !bed) {
      throw new Error('Selected PG, Room, or Bed does not exist.');
    }
    if (bed.status !== 'vacant' || bed.currentTenantId) {
      throw new Error(`Bed ${bed.bedNumber} in Room ${room.roomNumber} is not vacant (${bed.status}). Please choose a vacant bed.`);
    }

    const user = getAuthUser();
    const ownerId = user ? user.uid : 'demo-user-1';
    const moveInDate = String(payload.moveInDate || new Date().toISOString().split('T')[0]).trim();
    if (!moveInDate) throw new Error('Allocation / Move-in Date is required.');

    // Duplicate active PG tenant check within the same PG for this owner & mobile
    const dupTenant = pgState.pgTenants.find(
      t => t.ownerId === ownerId && t.pgId === pgId && (t.status === 'active' || !t.status) && normalizeKey(t.mobileNumber || t.mobile) === normalizeKey(cleanMobile)
    );
    if (dupTenant) {
      throw new Error(`Active tenant "${dupTenant.name}" is already registered with mobile ${cleanMobile} (Room ${dupTenant.roomNumber || '—'} • ${dupTenant.bedNumber || '—'}).`);
    }

    // Individual Food Preference & Automatic Rent Calculation from PG Config
    const allowedFoods = getAllowedFoodPreferences(pg);
    const requestedFood = String(payload.foodPreference || (allowedFoods.length === 1 ? allowedFoods[0] : '')).trim();
    if (!requestedFood) {
      throw new Error('Please select Food Preference for this tenant allocation.');
    }
    const rentResolution = resolveApplicableTenantRent(pg, room, bed, requestedFood, payload.sharingConfigId);
    const monthlyRent = rentResolution.isLegacyFallback && payload.monthlyRent !== undefined
      ? Math.max(0, Number(payload.monthlyRent) || 0)
      : rentResolution.applicableMonthlyRent;

    const advanceCalc = computePaymentSectionState(
      payload.advanceDueAmount !== undefined ? payload.advanceDueAmount : monthlyRent,
      payload.advancePaidAmount || 0,
      payload.advanceStatus
    );
    const depositCalc = computePaymentSectionState(
      payload.securityDepositAmount || 0,
      payload.securityDepositPaidAmount || 0,
      payload.securityDepositStatus
    );

    const advancePeriod = String(payload.advancePeriod || moveInDate.slice(0, 7)).trim();
    const advancePaymentDate = String(payload.advancePaymentDate || moveInDate).trim();
    const advPayValidated = validatePaymentMethodAndRef(
      payload.advanceMethod || 'UPI',
      payload.advanceTxnRef,
      advanceCalc.received,
      'Advance Rent'
    );
    const advanceMethod = advPayValidated.paymentMethod;
    const advanceTxnRef = advPayValidated.transactionReference;
    const advanceNotes = String(payload.advanceNotes || '').trim() || null;

    const depositPaymentDate = String(payload.securityDepositPaymentDate || payload.depositPaymentDate || moveInDate).trim();
    const depPayValidated = validatePaymentMethodAndRef(
      payload.securityDepositMethod || payload.depositMethod || 'UPI',
      payload.securityDepositTxnRef ?? payload.depositTxnRef,
      depositCalc.received,
      'Security Deposit'
    );
    const depositMethod = depPayValidated.paymentMethod;
    const depositTxnRef = depPayValidated.transactionReference;
    const depositRefundable = payload.securityDepositRefundable !== false;
    const depositNotes = String(payload.securityDepositNotes || payload.depositNotes || '').trim() || null;

    // Tenant App Account Linking / Creation
    const createTenantLogin = payload.createTenantLogin !== false;
    const tempPasswordInput = String(payload.temporaryPassword || '').trim();
    if (createTenantLogin && tempPasswordInput && tempPasswordInput.length < 6) {
      throw new Error('Temporary password must be at least 6 characters long.');
    }

    const fbDb = getDb();
    const now = new Date().toISOString();
    const authEmail = formatTenantAuthEmail(cleanMobile);

    let tenantAuthUid = null;
    let newAuthIdToken = null;
    let accountMode = 'not_created';
    let isFirstLogin = false;
    let issuedTempPassword = null;
    let linkedTenantId = null;

    if (createTenantLogin) {
      if (user && !isDemo() && fbDb) {
        const existingUser = await findExistingOwnerTenantUser(fbDb, ownerId, cleanMobile);
        if (existingUser) {
          tenantAuthUid = existingUser.uid;
          accountMode = 'reused_linked';
          isFirstLogin = Boolean(existingUser.data && existingUser.data.isFirstLogin);
          linkedTenantId = (existingUser.data && existingUser.data.tenantId) || null;
        } else {
          issuedTempPassword = tempPasswordInput || generateSecureTempPassword();
          const createdAuth = await createFirebaseTenantAuthUser(cleanMobile, issuedTempPassword);
          tenantAuthUid = createdAuth.tenantAuthUid;
          newAuthIdToken = createdAuth.idToken;
          accountMode = 'new_created';
          isFirstLogin = true;
        }
      } else {
        // Demo Mode simulation (checks if any existing tenant had same authLoginId)
        const prevDemoUser = pgState.pgTenants.find(t => t.authLoginId === cleanMobile && t.tenantAuthUid);
        if (prevDemoUser) {
          tenantAuthUid = prevDemoUser.tenantAuthUid;
          accountMode = 'reused_linked';
          isFirstLogin = Boolean(prevDemoUser.isFirstLogin);
          linkedTenantId = prevDemoUser.linkedTenantId || null;
        } else {
          issuedTempPassword = tempPasswordInput || generateSecureTempPassword();
          tenantAuthUid = `demo_auth_${cleanMobile}`;
          accountMode = 'new_created';
          isFirstLogin = true;
        }
      }
    }

    const electricityBillType = payload.electricityBillType !== undefined
      ? String(payload.electricityBillType || '').trim()
      : (pg.electricityBillType || 'included');
    const electricityFixedAmount = payload.electricityFixedAmount !== undefined
      ? Number(payload.electricityFixedAmount)
      : (pg.electricityFixedAmount !== undefined ? Number(pg.electricityFixedAmount) : null);
    const electricityRatePerUnit = payload.electricityRatePerUnit !== undefined
      ? Number(payload.electricityRatePerUnit)
      : (pg.electricityRatePerUnit !== undefined ? Number(pg.electricityRatePerUnit) : null);
    const initialMeterReading = payload.initialMeterReading !== undefined && payload.initialMeterReading !== ''
      ? Number(payload.initialMeterReading)
      : null;

    const tenantPayload = {
      ownerId,
      pgId,
      pgName: pg.name,
      roomId,
      roomNumber: room.roomNumber,
      floor: room.floor || '1st Floor',
      bedId,
      bedNumber: bed.bedNumber,
      name,
      mobile: cleanMobile,
      mobileNumber: cleanMobile,
      email: email || '',
      gender,
      occupation,
      totalMembers: Math.max(1, parseInt(payload.totalMembers, 10) || 1),
      currentAddress,
      emergencyContact,
      idProofType,
      documentNumber,
      sharingConfigId: rentResolution.sharingConfigId,
      sharingType: rentResolution.sharingType,
      foodPreference: rentResolution.foodPreference,
      moveInDate,
      allocationDate: moveInDate,
      monthlyRent,
      applicableMonthlyRent: monthlyRent,
      rentConfigVersion: rentResolution.rentConfigVersion,
      rentConfigReference: rentResolution.rentConfigReference,
      electricityBillType,
      ...(electricityFixedAmount !== null && !Number.isNaN(electricityFixedAmount) ? { electricityFixedAmount } : {}),
      ...(electricityRatePerUnit !== null && !Number.isNaN(electricityRatePerUnit) ? { electricityRatePerUnit } : {}),
      ...(initialMeterReading !== null && !Number.isNaN(initialMeterReading) ? { initialMeterReading } : {}),
      ...(payload.electricityPlan ? { electricityPlan: String(payload.electricityPlan).trim() } : {}),
      ...(linkedTenantId ? { linkedTenantId } : {}),

      // Advance Rent (separate from Security Deposit)
      advancePeriod,
      advanceDueAmount: advanceCalc.due,
      advancePaidAmount: advanceCalc.received,
      advanceRemainingAmount: advanceCalc.remaining,
      advancePaymentStatus: advanceCalc.status,

      // Security Deposit (never counted as monthly rent)
      securityDepositAmount: depositCalc.due,
      securityDepositPaidAmount: depositCalc.received,
      securityDepositRemainingAmount: depositCalc.remaining,
      securityDepositStatus: depositCalc.status,
      securityDepositRefundable: depositRefundable,
      securityDepositNotes: depositNotes,

      // Legacy display alias for Phase 1 Recent Tenants badge
      paymentStatus: advanceCalc.status,

      // Auth Linking (NO plain-text password persisted in Firestore!)
      tenantAuthUid: tenantAuthUid || null,
      authLoginId: createTenantLogin ? cleanMobile : null,
      authEmail: createTenantLogin ? authEmail : null,
      accountStatus: createTenantLogin ? (accountMode === 'reused_linked' ? 'reused_linked' : 'active') : 'not_created',
      loginStatus: createTenantLogin ? 'active' : 'not_created',
      isFirstLogin,
      hasTempCredentialVault: Boolean(accountMode === 'new_created' && issuedTempPassword && isFirstLogin),

      status: 'active',
      createdAt: now,
      updatedAt: now
    };

    const createdPayments = [];
    let createdTenant;

    if (user && !isDemo() && fbDb) {
      // Check live duplicate active PG tenant in Firestore as well
      try {
        const dupSnap = await fbDb.collection('pg_tenants')
          .where('ownerId', '==', ownerId)
          .where('mobileNumber', '==', cleanMobile)
          .get();
        const activeDup = dupSnap.docs.find(d => {
          const data = d.data();
          return data.pgId === pgId && (data.status || 'active') === 'active';
        });
        if (activeDup) {
          if (newAuthIdToken) await deleteFirebaseAuthUserByToken(newAuthIdToken);
          throw new Error(`An active PG tenant with mobile ${cleanMobile} is already registered.`);
        }
      } catch (dupErr) {
        if (dupErr.message && dupErr.message.includes('already registered')) throw dupErr;
      }

      const tenantRef = fbDb.collection('pg_tenants').doc();
      const bedRef = fbDb.collection('pg_beds').doc(bedId);

      try {
        await fbDb.runTransaction(async (tx) => {
          const bedSnap = await tx.get(bedRef);
          if (!bedSnap.exists) {
            throw new Error('Selected bed no longer exists.');
          }
          const bedData = bedSnap.data();
          if (bedData.ownerId !== ownerId || bedData.pgId !== pgId || bedData.roomId !== roomId) {
            throw new Error('Unauthorized or mismatched PG/Room bed selection.');
          }
          if (bedData.status !== 'vacant' || bedData.currentTenantId) {
            throw new Error(`Bed ${bedData.bedNumber} is no longer vacant (concurrent allocation conflict). Please select another vacant bed.`);
          }

          tx.set(tenantRef, tenantPayload);
          tx.update(bedRef, {
            status: 'occupied',
            currentTenantId: tenantRef.id,
            currentTenantName: name,
            monthlyRent,
            updatedAt: now
          });

          if (tenantAuthUid) {
            const userRef = fbDb.collection('users').doc(tenantAuthUid);
            const userDocPayload = {
              uid: tenantAuthUid,
              role: 'tenant',
              name,
              email: authEmail,
              phone: cleanMobile,
              mobileNumber: cleanMobile,
              ownerId,
              tenantId: tenantRef.id,
              propertyId: pgId,
              unitId: roomId,
              pgId,
              roomId,
              bedId,
              businessModule: 'pg',
              isFirstLogin,
              loginStatus: 'active',
              updatedAt: now
            };
            if (email) userDocPayload.contactEmail = email;
            if (accountMode === 'new_created') userDocPayload.createdAt = now;
            tx.set(userRef, userDocPayload, { merge: true });
          }

          if (advanceCalc.received > 0) {
            const advPayRef = fbDb.collection('pg_payments').doc();
            const advPayDoc = {
              ownerId, pgId, roomId, bedId,
              pgTenantId: tenantRef.id,
              tenantName: name,
              tenantAuthUid: tenantAuthUid || null,
              paymentCategory: 'advance_rent',
              billingPeriod: advancePeriod,
              expectedAmount: advanceCalc.due,
              amount: advanceCalc.received,
              paymentDate: advancePaymentDate,
              paymentMethod: advanceMethod,
              paymentStatusAtTime: advanceCalc.status,
              transactionReference: advanceTxnRef,
              notes: advanceNotes || 'Initial monthly advance rent',
              createdAt: now
            };
            tx.set(advPayRef, advPayDoc);
            createdPayments.push({ id: advPayRef.id, ...advPayDoc });
          }

          if (depositCalc.received > 0) {
            const depPayRef = fbDb.collection('pg_payments').doc();
            const depPayDoc = {
              ownerId, pgId, roomId, bedId,
              pgTenantId: tenantRef.id,
              tenantName: name,
              tenantAuthUid: tenantAuthUid || null,
              paymentCategory: 'security_deposit',
              billingPeriod: null,
              expectedAmount: depositCalc.due,
              amount: depositCalc.received,
              paymentDate: depositPaymentDate,
              paymentMethod: depositMethod,
              paymentStatusAtTime: depositCalc.status,
              transactionReference: depositTxnRef,
              notes: depositNotes || (depositRefundable ? 'Refundable security deposit' : 'Non-refundable security deposit'),
              createdAt: now
            };
            tx.set(depPayRef, depPayDoc);
            createdPayments.push({ id: depPayRef.id, ...depPayDoc });
          }
        });

        createdTenant = { id: tenantRef.id, ...tenantPayload };
      } catch (txErr) {
        if (newAuthIdToken) {
          await deleteFirebaseAuthUserByToken(newAuthIdToken);
        }
        throw txErr;
      }
    } else {
      // Demo / In-Memory Atomic Check & Commit
      const liveBed = pgState.pgBeds.find(b => b.id === bedId);
      if (!liveBed || liveBed.status !== 'vacant' || liveBed.currentTenantId) {
        throw new Error(`Bed ${bed.bedNumber} is no longer vacant (concurrent allocation conflict).`);
      }
      const tenantId = `pgt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      createdTenant = { id: tenantId, ...tenantPayload };
      liveBed.status = 'occupied';
      liveBed.currentTenantId = tenantId;
      liveBed.currentTenantName = name;
      liveBed.monthlyRent = monthlyRent;
      liveBed.updatedAt = now;
      pgState.pgTenants.push(createdTenant);

      if (advanceCalc.received > 0) {
        const p = {
          id: `pgpay_${Date.now()}_adv_${Math.random().toString(36).slice(2, 6)}`,
          ownerId, pgId, roomId, bedId, pgTenantId: tenantId, tenantName: name,
          tenantAuthUid: tenantAuthUid || null,
          paymentCategory: 'advance_rent', billingPeriod: advancePeriod,
          expectedAmount: advanceCalc.due, amount: advanceCalc.received,
          paymentDate: advancePaymentDate, paymentMethod: advanceMethod,
          paymentStatusAtTime: advanceCalc.status, transactionReference: advanceTxnRef,
          notes: advanceNotes || 'Initial monthly advance rent', createdAt: now
        };
        pgState.pgPayments.push(p);
        createdPayments.push(p);
      }

      if (depositCalc.received > 0) {
        const p = {
          id: `pgpay_${Date.now()}_dep_${Math.random().toString(36).slice(2, 6)}`,
          ownerId, pgId, roomId, bedId, pgTenantId: tenantId, tenantName: name,
          tenantAuthUid: tenantAuthUid || null,
          paymentCategory: 'security_deposit', billingPeriod: null,
          expectedAmount: depositCalc.due, amount: depositCalc.received,
          paymentDate: depositPaymentDate, paymentMethod: depositMethod,
          paymentStatusAtTime: depositCalc.status, transactionReference: depositTxnRef,
          notes: depositNotes || (depositRefundable ? 'Refundable security deposit' : 'Non-refundable security deposit'),
          createdAt: now
        };
        pgState.pgPayments.push(p);
        createdPayments.push(p);
      }
    }

    let vaultStatus = 'not_applicable';
    if (accountMode === 'new_created' && issuedTempPassword && isFirstLogin) {
      if (user && !isDemo() && fbDb) {
        try {
          await callPgCloudFunction('storePgTempCredential', {
            pgTenantId: createdTenant.id,
            temporaryPassword: issuedTempPassword
          });
          vaultStatus = 'stored_encrypted';
        } catch (vaultErr) {
          vaultStatus = (vaultErr && vaultErr.code === 'FUNCTIONS_UNAVAILABLE') ? 'functions_not_deployed' : 'vault_error';
        }
      } else {
        // Encrypted / segregated session vault for Demo & offline verification (never on pg_tenants/users)
        pgState._demoTempCredVault[createdTenant.id] = issuedTempPassword;
        vaultStatus = 'stored_demo_vault';
      }
    }

    if (!pgState.pgTenants.some(t => t.id === createdTenant.id)) {
      pgState.pgTenants.push(createdTenant);
    }
    const localBed = pgState.pgBeds.find(b => b.id === bedId);
    if (localBed) {
      localBed.status = 'occupied';
      localBed.currentTenantId = createdTenant.id;
      localBed.currentTenantName = name;
      localBed.monthlyRent = monthlyRent;
    }
    createdPayments.forEach(p => {
      if (!pgState.pgPayments.some(x => x.id === p.id)) pgState.pgPayments.push(p);
    });

    notifyRender();
    return {
      tenant: createdTenant,
      payments: createdPayments,
      accountInfo: {
        created: createTenantLogin,
        accountMode,
        ownerId,
        tenantName: name,
        loginId: createTenantLogin ? cleanMobile : null,
        authEmail: createTenantLogin ? authEmail : null,
        mobileNumber: cleanMobile,
        isFirstLogin,
        temporaryPassword: accountMode === 'new_created' ? (issuedTempPassword || null) : null,
        vaultStatus
      }
    };
  }

  async function updatePgTenantDetails(tenantId, updates) {
    const idx = pgState.pgTenants.findIndex(t => t.id === tenantId);
    if (idx === -1) throw new Error('PG Tenant not found.');
    const existing = pgState.pgTenants[idx];

    const name = String(updates.name ?? existing.name ?? '').trim();
    if (!name) throw new Error('Tenant Full Name is required.');

    const cleanMobile = normalizeIndianMobile(updates.mobile ?? existing.mobileNumber ?? existing.mobile);
    const email = validateRequiredEmail(updates.email !== undefined ? updates.email : existing.email);
    const gender = String(updates.gender ?? existing.gender ?? '').trim().toLowerCase();
    if (!['male', 'female', 'other'].includes(gender)) {
      throw new Error('Gender is required (Male, Female, or Other).');
    }

    const occupation = String(updates.occupation !== undefined ? updates.occupation : (existing.occupation || '')).trim();
    if (!occupation) throw new Error('Occupation is required.');

    const emergencyContact = String(updates.emergencyContact !== undefined ? updates.emergencyContact : (existing.emergencyContact || '')).trim();
    if (!emergencyContact) throw new Error('Emergency Contact is required.');

    const currentAddress = String(updates.currentAddress !== undefined ? updates.currentAddress : (existing.currentAddress || '')).trim();
    if (!currentAddress) throw new Error('Current Address is required.');

    const idValidated = validateIdProofNumber(
      updates.idProofType ?? existing.idProofType,
      updates.documentNumber !== undefined ? updates.documentNumber : existing.documentNumber
    );
    const idProofType = idValidated.idProofType;
    const documentNumber = idValidated.documentNumber;

    const dupTenant = pgState.pgTenants.find(
      t => t.id !== tenantId && t.ownerId === existing.ownerId && t.pgId === existing.pgId &&
        (t.status === 'active' || !t.status) &&
        normalizeKey(t.mobileNumber || t.mobile) === normalizeKey(cleanMobile)
    );
    if (dupTenant) {
      throw new Error(`Another active PG tenant "${dupTenant.name}" already uses mobile ${cleanMobile} in this PG.`);
    }

    let foodPreference = existing.foodPreference || 'With Food';
    let monthlyRent = Number(existing.applicableMonthlyRent ?? existing.monthlyRent ?? 0);
    let rentConfigVersion = existing.rentConfigVersion;
    let rentConfigReference = existing.rentConfigReference;

    if (updates.foodPreference !== undefined) {
      const pg = pgState.pgProperties.find(p => p.id === existing.pgId);
      if (pg) {
        const allowed = getAllowedFoodPreferences(pg);
        const match = allowed.find(f => normalizeKey(f) === normalizeKey(updates.foodPreference));
        if (!match) {
          throw new Error(`Food preference "${updates.foodPreference}" is disabled by ${pg.name}.`);
        }
        foodPreference = match;
        if (updates.recalculateRentFromFood === true) {
          const room = pgState.pgRooms.find(r => r.id === existing.roomId);
          const bed = pgState.pgBeds.find(b => b.id === existing.bedId);
          if (room) {
            const calc = resolveApplicableTenantRent(pg, room, bed, foodPreference, existing.sharingConfigId);
            monthlyRent = calc.applicableMonthlyRent;
            rentConfigVersion = calc.rentConfigVersion;
            rentConfigReference = calc.rentConfigReference;
          }
        }
      }
    }

    if (updates.monthlyRent !== undefined) {
      monthlyRent = Math.max(0, Number(updates.monthlyRent) || 0);
    }

    const now = new Date().toISOString();
    const cleanUpdates = {
      name,
      mobile: cleanMobile,
      mobileNumber: cleanMobile,
      email,
      gender,
      occupation,
      totalMembers: Math.max(1, parseInt(updates.totalMembers ?? existing.totalMembers, 10) || 1),
      currentAddress,
      emergencyContact,
      idProofType,
      documentNumber,
      foodPreference,
      monthlyRent,
      applicableMonthlyRent: monthlyRent,
      ...(rentConfigVersion !== undefined ? { rentConfigVersion } : {}),
      ...(rentConfigReference !== undefined ? { rentConfigReference } : {}),
      securityDepositRefundable: updates.securityDepositRefundable !== undefined ? Boolean(updates.securityDepositRefundable) : (existing.securityDepositRefundable !== false),
      updatedAt: now
    };

    const user = getAuthUser();
    const fbDb = getDb();
    if (user && !isDemo() && fbDb) {
      const batch = fbDb.batch();
      batch.update(fbDb.collection('pg_tenants').doc(tenantId), cleanUpdates);
      if (existing.bedId && name !== existing.name) {
        batch.update(fbDb.collection('pg_beds').doc(existing.bedId), { currentTenantName: name, updatedAt: now });
      }
      if (existing.tenantAuthUid) {
        const userPatch = { name, updatedAt: now };
        if (email !== null) userPatch.contactEmail = email;
        batch.set(fbDb.collection('users').doc(existing.tenantAuthUid), userPatch, { merge: true });
      }
      await batch.commit();
    }

    pgState.pgTenants[idx] = { ...existing, ...cleanUpdates };
    const bed = pgState.pgBeds.find(b => b.id === existing.bedId);
    if (bed) bed.currentTenantName = name;

    notifyRender();
    return pgState.pgTenants[idx];
  }

  async function recordPgTenantPayment(payload) {
    const tenantId = payload.pgTenantId;
    const idx = pgState.pgTenants.findIndex(t => t.id === tenantId);
    if (idx === -1) throw new Error('PG Tenant not found.');
    const tenant = pgState.pgTenants[idx];

    const category = payload.paymentCategory === 'security_deposit' ? 'security_deposit' : 'advance_rent';
    const amount = Number(payload.amount) || 0;
    if (amount <= 0) throw new Error('Payment amount must be greater than ₹0.');

    const paymentDate = String(payload.paymentDate || new Date().toISOString().split('T')[0]).trim();
    const isDeposit = category === 'security_deposit';
    const validatedPay = validatePaymentMethodAndRef(
      payload.paymentMethod || 'UPI',
      payload.transactionReference,
      amount,
      isDeposit ? 'Security Deposit' : 'Advance Rent'
    );
    const paymentMethod = validatedPay.paymentMethod;
    const txnRef = validatedPay.transactionReference;
    const notes = String(payload.notes || '').trim() || null;
    const due = isDeposit ? Number(tenant.securityDepositAmount || 0) : Number(tenant.advanceDueAmount || 0);
    const prevPaid = isDeposit ? Number(tenant.securityDepositPaidAmount || 0) : Number(tenant.advancePaidAmount || 0);
    const remainingBefore = Math.max(0, due - prevPaid);

    if (amount > remainingBefore) {
      throw new Error(`Amount (₹${amount.toLocaleString('en-IN')}) exceeds remaining balance (₹${remainingBefore.toLocaleString('en-IN')}).`);
    }

    const nextPaid = prevPaid + amount;
    const nextRemaining = Math.max(0, due - nextPaid);
    const nextStatus = due === 0 || nextRemaining === 0 ? 'paid' : 'partial';
    const now = new Date().toISOString();

    const tenantPatch = isDeposit
      ? {
          securityDepositPaidAmount: nextPaid,
          securityDepositRemainingAmount: nextRemaining,
          securityDepositStatus: nextStatus,
          updatedAt: now
        }
      : {
          advancePaidAmount: nextPaid,
          advanceRemainingAmount: nextRemaining,
          advancePaymentStatus: nextStatus,
          paymentStatus: nextStatus,
          updatedAt: now
        };

    const paymentDoc = {
      ownerId: tenant.ownerId,
      pgId: tenant.pgId,
      roomId: tenant.roomId,
      bedId: tenant.bedId,
      pgTenantId: tenant.id,
      tenantName: tenant.name,
      tenantAuthUid: tenant.tenantAuthUid || null,
      paymentCategory: category,
      billingPeriod: isDeposit ? null : (tenant.advancePeriod || null),
      expectedAmount: due,
      amount,
      paymentDate,
      paymentMethod,
      paymentStatusAtTime: nextStatus,
      transactionReference: txnRef,
      notes: notes || (isDeposit ? 'Security deposit payment' : 'Advance rent balance payment'),
      createdAt: now
    };

    const user = getAuthUser();
    const fbDb = getDb();
    let createdPayment;

    if (user && !isDemo() && fbDb) {
      const tenantRef = fbDb.collection('pg_tenants').doc(tenant.id);
      const payRef = fbDb.collection('pg_payments').doc();
      await fbDb.runTransaction(async (tx) => {
        const snap = await tx.get(tenantRef);
        if (!snap.exists) throw new Error('Tenant record no longer exists.');
        tx.set(payRef, paymentDoc);
        tx.update(tenantRef, tenantPatch);
      });
      createdPayment = { id: payRef.id, ...paymentDoc };
    } else {
      createdPayment = { id: `pgpay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, ...paymentDoc };
    }

    pgState.pgTenants[idx] = { ...tenant, ...tenantPatch };
    if (!pgState.pgPayments.some(p => p.id === createdPayment.id)) {
      pgState.pgPayments.push(createdPayment);
    }

    notifyRender();
    return { tenant: pgState.pgTenants[idx], payment: createdPayment };
  }

  async function togglePgTenantLoginStatus(tenantId, nextStatus) {
    const idx = pgState.pgTenants.findIndex(t => t.id === tenantId);
    if (idx === -1) throw new Error('PG Tenant not found.');
    const tenant = pgState.pgTenants[idx];
    if (!tenant.tenantAuthUid) throw new Error('This tenant does not have a linked Rentora Tenant App account.');

    const cleanStatus = nextStatus === 'disabled' ? 'disabled' : 'active';
    const now = new Date().toISOString();
    const patch = { loginStatus: cleanStatus, accountStatus: cleanStatus, updatedAt: now };

    const user = getAuthUser();
    const fbDb = getDb();
    if (user && !isDemo() && fbDb) {
      const batch = fbDb.batch();
      batch.update(fbDb.collection('pg_tenants').doc(tenantId), patch);
      batch.set(fbDb.collection('users').doc(tenant.tenantAuthUid), { loginStatus: cleanStatus, updatedAt: now }, { merge: true });
      await batch.commit();
    }

    pgState.pgTenants[idx] = { ...tenant, ...patch };
    notifyRender();
    return pgState.pgTenants[idx];
  }

  function getPgTenantPayments(tenantId) {
    return pgState.pgPayments
      .filter(p => p.pgTenantId === tenantId)
      .slice()
      .sort((a, b) => (b.createdAt || b.paymentDate || '').localeCompare(a.createdAt || a.paymentDate || ''));
  }

  function getActivePgId() {
    return pgState.activePgProperty ? pgState.activePgProperty.id : null;
  }

  function normalizeSharingType(sharingType, totalBeds) {
    const s = String(sharingType || '').toLowerCase();
    if (s === 'single') return 'Single';
    if (s === 'double') return 'Double';
    if (s === 'triple') return 'Triple';
    if (s === 'custom') return 'Custom';
    if (totalBeds === 1) return 'Single';
    if (totalBeds === 2) return 'Double';
    if (totalBeds === 3) return 'Triple';
    return 'Custom';
  }

  function computePgDashboardStats(pgId) {
    const targetId = pgId || getActivePgId();
    if (!targetId) {
      return {
        totalRooms: 0,
        totalBeds: 0,
        occupiedBeds: 0,
        vacantBeds: 0,
        inactiveBeds: 0,
        expectedMonthlyIncome: 0,
        occupancyPercent: 0
      };
    }

    const rooms = pgState.pgRooms.filter(r => r.pgId === targetId);
    const beds = pgState.pgBeds.filter(b => b.pgId === targetId);
    const activeTenants = pgState.pgTenants.filter(t => t.pgId === targetId && (t.status === 'active' || !t.status));
    const totalTenants = activeTenants.length;

    const totalRooms = rooms.length;

    let totalBeds = beds.length;
    let occupiedBeds = beds.filter(b => b.status === 'occupied').length;
    let inactiveBeds = beds.filter(b => b.status === 'inactive').length;
    let vacantBeds = beds.filter(b => b.status === 'vacant' || !b.status).length;

    // Fallback when rooms exist in DB without bed child documents yet
    if (totalBeds === 0 && rooms.length > 0) {
      totalBeds = rooms.reduce((sum, r) => sum + (Number(r.totalBeds) || 0), 0);
      occupiedBeds = Math.min(totalBeds, activeTenants.length);
      vacantBeds = Math.max(0, totalBeds - occupiedBeds);
      inactiveBeds = 0;
    }

    // Monthly Expected Rent (uses individual tenant applicable rent, strictly excludes Security Deposits!)
    let expectedMonthlyIncome = 0;
    if (activeTenants.length > 0) {
      const tenantSum = activeTenants.reduce((sum, t) => sum + (Number(t.applicableMonthlyRent ?? t.monthlyRent ?? t.rent) || 0), 0);
      const occupiedBedIdsWithTenant = new Set(activeTenants.map(t => t.bedId).filter(Boolean));
      const extraOccupiedBedRent = beds
        .filter(b => b.status === 'occupied' && !occupiedBedIdsWithTenant.has(b.id))
        .reduce((sum, b) => sum + (Number(b.monthlyRent) || 0), 0);
      expectedMonthlyIncome = tenantSum + extraOccupiedBedRent;
    } else {
      expectedMonthlyIncome = beds
        .filter(b => b.status === 'occupied')
        .reduce((sum, b) => sum + (Number(b.monthlyRent) || 0), 0);
    }

    const advanceRentReceived = activeTenants.reduce((sum, t) => sum + (Number(t.advancePaidAmount) || 0), 0);
    const outstandingAdvanceAmount = activeTenants.reduce((sum, t) => sum + (Number(t.advanceRemainingAmount) || 0), 0);
    const totalSecurityDepositsHeld = activeTenants.reduce((sum, t) => sum + (Number(t.securityDepositPaidAmount) || 0), 0);

    const occupancyPercent = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

    return {
      totalRooms,
      totalBeds,
      occupiedBeds,
      vacantBeds,
      inactiveBeds,
      totalTenants,
      expectedMonthlyIncome,
      advanceRentReceived,
      outstandingAdvanceAmount,
      totalSecurityDepositsHeld,
      occupancyPercent
    };
  }

  function computePgRoomOverview(pgId) {
    const targetId = pgId || getActivePgId();
    if (!targetId) return [];

    const rooms = pgState.pgRooms
      .filter(r => r.pgId === targetId)
      .slice()
      .sort((a, b) => String(a.roomNumber || '').localeCompare(String(b.roomNumber || ''), undefined, { numeric: true }));

    return rooms.map(room => {
      const roomBeds = pgState.pgBeds
        .filter(b => b.pgId === targetId && b.roomId === room.id)
        .slice()
        .sort((a, b) => String(a.bedNumber || '').localeCompare(String(b.bedNumber || ''), undefined, { numeric: true }));
      const roomTenants = pgState.pgTenants.filter(t => t.pgId === targetId && t.roomId === room.id && (t.status === 'active' || !t.status));

      const totalBeds = roomBeds.length > 0 ? roomBeds.length : (Number(room.totalBeds) || 0);
      const occupiedBeds = roomBeds.length > 0
        ? roomBeds.filter(b => b.status === 'occupied').length
        : Math.min(totalBeds, roomTenants.length);
      const inactiveBeds = roomBeds.filter(b => b.status === 'inactive').length;
      const vacantBeds = roomBeds.length > 0
        ? roomBeds.filter(b => b.status === 'vacant' || !b.status).length
        : Math.max(0, totalBeds - occupiedBeds);
      const sharingLabel = normalizeSharingType(room.sharingType, totalBeds);

      return {
        id: room.id,
        pgId: targetId,
        roomNumber: room.roomNumber || '—',
        floor: room.floor || 'Ground Floor',
        status: room.status === 'inactive' ? 'inactive' : 'active',
        sharingType: room.sharingName || (sharingLabel === 'Custom'
          ? `Custom (${room.customSharingCount || totalBeds})`
          : sharingLabel),
        sharingName: room.sharingName || sharingLabel,
        sharingConfigId: room.sharingConfigId || null,
        rawSharingType: sharingLabel,
        customSharingCount: room.customSharingCount || (sharingLabel === 'Custom' ? totalBeds : null),
        totalBeds,
        occupiedBeds,
        vacantBeds,
        inactiveBeds,
        defaultBedRent: Number(room.defaultBedRent) || (roomBeds[0] ? Number(roomBeds[0].monthlyRent) || 0 : 0),
        beds: roomBeds,
        tenants: roomTenants
      };
    });
  }

  function getRecentPgTenants(pgId, limitCount = 5) {
    const targetId = pgId || getActivePgId();
    if (!targetId) return [];

    return pgState.pgTenants
      .filter(t => t.pgId === targetId && (t.status === 'active' || !t.status))
      .slice()
      .sort((a, b) => (b.createdAt || b.moveInDate || '').localeCompare(a.createdAt || a.moveInDate || ''))
      .slice(0, limitCount);
  }

  // =========================================================================
  // PHASE 4: PG MONTHLY BILLING, PREVIOUS DUE LEDGER & PAYMENT COLLECTION
  // =========================================================================
  function validateBillingMonth(rawMonth) {
    const m = String(rawMonth || '').trim();
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(m)) {
      throw new Error('Please select a valid billing month (YYYY-MM).');
    }
    return m;
  }

  function sortPgBillsChronological(bills) {
    return (bills || []).slice().sort((a, b) => {
      const mA = String(a.billingMonth || '');
      const mB = String(b.billingMonth || '');
      if (mA !== mB) return mA.localeCompare(mB);
      const nA = String(a.billNumber || '');
      const nB = String(b.billNumber || '');
      if (nA !== nB) return nA.localeCompare(nB);
      return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
    });
  }

  function decoratePgBillsForTenant(tenantBills) {
    if (!Array.isArray(tenantBills) || tenantBills.length === 0) return [];
    const sorted = sortPgBillsChronological(tenantBills);
    let accumulatedPriorRemaining = 0;

    return sorted.map((bill, index) => {
      const currentRent = Math.max(0, Number(bill.currentRent ?? bill.applicableMonthlyRent ?? 0) || 0);
      const transferAdjustmentApplied = Math.max(0, Number(bill.transferAdjustmentApplied || 0));
      const previousDue = Math.max(0, Number(bill.previousDue || 0));
      const advanceCreditApplied = Math.max(0, Number(bill.advanceCreditApplied || 0));
      const grossCurrentCharge = currentRent + transferAdjustmentApplied;
      const creditToCurrent = Math.min(grossCurrentCharge, advanceCreditApplied);
      const creditToPrev = Math.max(0, advanceCreditApplied - creditToCurrent);
      const netCurrentRent = Math.max(0, grossCurrentCharge - creditToCurrent);
      const netPreviousDue = Math.max(0, previousDue - creditToPrev);
      const totalPayable = netCurrentRent + netPreviousDue;
      const paidAmount = Math.max(0, Number(bill.paidAmount || 0));

      let previousDuePaid = 0;
      let previousDueRemaining = 0;
      let currentBillPaid = 0;
      let currentBillRemaining = 0;
      let remainingAmount = 0;

      if (index === 0) {
        previousDuePaid = Math.min(netPreviousDue, paidAmount);
        previousDueRemaining = Math.max(0, netPreviousDue - previousDuePaid);
        const remForCurrent = Math.max(0, paidAmount - previousDuePaid);
        currentBillPaid = Math.min(netCurrentRent, remForCurrent);
        currentBillRemaining = Math.max(0, netCurrentRent - currentBillPaid);
        remainingAmount = previousDueRemaining + currentBillRemaining;
        accumulatedPriorRemaining = remainingAmount;
      } else {
        const effectivePriorOutstanding = Math.max(0, accumulatedPriorRemaining - creditToPrev);
        previousDueRemaining = Math.min(netPreviousDue, effectivePriorOutstanding);
        previousDuePaid = Math.max(0, netPreviousDue - previousDueRemaining);
        currentBillPaid = Math.min(netCurrentRent, paidAmount);
        currentBillRemaining = Math.max(0, netCurrentRent - currentBillPaid);
        remainingAmount = previousDueRemaining + currentBillRemaining;
        accumulatedPriorRemaining = remainingAmount;
      }

      const totalPaymentAllocated = previousDuePaid + currentBillPaid;
      let paymentStatus = 'unpaid';
      if (remainingAmount === 0 && (totalPayable > 0 || paidAmount > 0 || advanceCreditApplied > 0)) {
        paymentStatus = 'paid';
      } else if (currentBillPaid > 0 || previousDuePaid > 0 || paidAmount > 0) {
        paymentStatus = 'partial';
      }

      return {
        ...bill,
        currentRent,
        transferAdjustmentApplied,
        previousDue,
        advanceCreditApplied,
        netCurrentRent,
        totalPayable,
        paidAmount,
        previousDuePaid,
        previousDueRemaining,
        currentBillPaid,
        currentBillRemaining,
        totalPaymentAllocated,
        remainingAmount,
        paymentStatus
      };
    });
  }

  function decorateAllPgBills(bills) {
    if (!Array.isArray(bills) || bills.length === 0) return [];
    const byTenant = {};
    bills.forEach(b => {
      if (!b) return;
      const key = b.pgTenantId || 'unknown';
      if (!byTenant[key]) byTenant[key] = [];
      byTenant[key].push(b);
    });
    const out = [];
    Object.values(byTenant).forEach(list => {
      decoratePgBillsForTenant(list).forEach(dec => out.push(dec));
    });
    return sortPgBillsChronological(out);
  }

  function calculatePgPreviousDue(pgTenantId, billingMonth) {
    const targetMonth = validateBillingMonth(billingMonth);
    const priorBills = (pgState.pgBills || []).filter(
      b => b.pgTenantId === pgTenantId && String(b.billingMonth || '') < targetMonth && b.status !== 'cancelled'
    );
    if (priorBills.length === 0) {
      return { previousDue: 0, sourceBillIds: [] };
    }
    const decorated = decoratePgBillsForTenant(priorBills);
    const last = decorated[decorated.length - 1];
    const previousDue = Math.max(0, Number(last ? last.remainingAmount : 0) || 0);
    const sourceBillIds = decorated.filter(b => b.currentBillRemaining > 0).map(b => b.id);
    return { previousDue, sourceBillIds };
  }

  function getEligiblePgTenantsForBilling(pgId) {
    const targetPgId = pgId || getActivePgId();
    if (!targetPgId) return [];
    const pgBeds = pgState.pgBeds || [];

    return (pgState.pgTenants || []).filter(t => {
      if (t.pgId !== targetPgId) return false;
      if (t.status && t.status !== 'active') return false;
      if (t.bedId && pgBeds.length > 0) {
        const bed = pgBeds.find(b => b.id === t.bedId);
        if (!bed || bed.status !== 'occupied' || bed.currentTenantId !== t.id) {
          return false;
        }
      }
      return true;
    });
  }

  function generateNextPgBillNumber(billingMonth, existingBills) {
    const yyyymm = String(billingMonth || '').replace('-', '');
    const used = new Set((existingBills || pgState.pgBills || []).map(b => String(b.billNumber || '')));
    let seq = (existingBills || pgState.pgBills || []).filter(b => b.billingMonth === billingMonth).length + 1;
    while (used.has(`PGB-${yyyymm}-${String(seq).padStart(4, '0')}`)) {
      seq += 1;
    }
    return `PGB-${yyyymm}-${String(seq).padStart(4, '0')}`;
  }

  function generateNextPgReceiptNumber(existingPayments) {
    const todayCompact = new Date().toISOString().slice(0, 7).replace('-', '');
    const used = new Set((existingPayments || pgState.pgPayments || []).map(p => String(p.receiptNumber || '')));
    let seq = (existingPayments || pgState.pgPayments || []).filter(p => p.paymentCategory === 'monthly_rent').length + 1;
    while (used.has(`PGREC-${todayCompact}-${String(seq).padStart(4, '0')}`)) {
      seq += 1;
    }
    return `PGREC-${todayCompact}-${String(seq).padStart(4, '0')}`;
  }

  async function generatePgBillForTenant(payload) {
    const pgId = payload.pgId || getActivePgId();
    const pg = pgState.pgProperties.find(p => p.id === pgId);
    if (!pg) throw new Error('Selected PG property not found.');

    const billingMonth = validateBillingMonth(payload.billingMonth);
    const tenantId = payload.pgTenantId;
    const tenant = (pgState.pgTenants || []).find(t => t.id === tenantId && t.pgId === pgId);
    if (!tenant) throw new Error('Tenant not found in selected PG property.');
    if (tenant.status && tenant.status !== 'active') {
      throw new Error(`Cannot generate bill for inactive tenant "${tenant.name}".`);
    }

    const bed = tenant.bedId ? (pgState.pgBeds || []).find(b => b.id === tenant.bedId) : null;
    if (bed && (bed.status !== 'occupied' || bed.currentTenantId !== tenant.id)) {
      throw new Error(`Cannot generate bill: ${bed.bedNumber} in Room ${bed.roomNumber} is ${bed.status}, not occupied by ${tenant.name}.`);
    }

    const dupBill = (pgState.pgBills || []).find(
      b => b.pgTenantId === tenant.id && b.billingMonth === billingMonth && b.status !== 'cancelled'
    );
    if (dupBill) {
      throw new Error(`Monthly bill ${dupBill.billNumber} already exists for ${tenant.name} (${billingMonth}).`);
    }

    const room = (pgState.pgRooms || []).find(r => r.id === tenant.roomId) || null;
    const planForMonth = resolveTenantBillingPlanForMonth(tenant, billingMonth);
    const currentRent = Math.max(0, Number(planForMonth.currentRent || 0) || 0);
    const prevDueMeta = calculatePgPreviousDue(tenant.id, billingMonth);

    // Apply any pending positive prorated rent adjustments (from already-billed prior-month transfers) at most once
    const pendingPositiveAdjs = (pgState.pgTransferAdjustments || []).filter(a =>
      a.pgTenantId === tenant.id &&
      a.status === 'pending' &&
      Number(a.amount || 0) > 0 &&
      a.adjustmentType === 'prorated_upgrade_charge' &&
      (!a.effectiveFromMonth || billingMonth >= a.effectiveFromMonth)
    );
    const transferAdjustmentApplied = pendingPositiveAdjs.reduce((s, a) => s + (Number(a.amount) || 0), 0);

    // Apply eligible available transfer advance credits at most once
    const eligibleCredits = (pgState.pgAdvanceCredits || []).filter(c =>
      c.pgTenantId === tenant.id &&
      c.status === 'available' &&
      Number(c.amount || 0) > 0 &&
      (!c.effectiveFromMonth || billingMonth >= c.effectiveFromMonth)
    );
    const grossPayable = currentRent + transferAdjustmentApplied + prevDueMeta.previousDue;
    let remainingGrossCap = grossPayable;
    const appliedCredits = [];
    for (const c of eligibleCredits) {
      if (remainingGrossCap <= 0) break;
      const amt = Math.min(remainingGrossCap, Number(c.amount || 0));
      if (amt > 0) {
        const advSliceCap = c.advanceCreditSlice !== undefined ? Math.max(0, Number(c.advanceCreditSlice || 0)) : amt;
        const appliedAdvanceSlice = Math.min(amt, advSliceCap);
        appliedCredits.push({ credit: c, appliedAmount: amt, appliedAdvanceSlice });
        remainingGrossCap -= amt;
      }
    }
    const advanceCreditApplied = appliedCredits.reduce((s, x) => s + x.appliedAmount, 0);
    const advanceUtilizedFromCredits = appliedCredits.reduce((s, x) => s + (Number(x.appliedAdvanceSlice) || 0), 0);
    const totalPayable = Math.max(0, grossPayable - advanceCreditApplied);

    const todayStr = new Date().toISOString().split('T')[0];
    const billDate = String(payload.billDate || todayStr).trim();
    const dueDate = String(payload.dueDate || `${billingMonth}-10`).trim();
    const user = getAuthUser();
    const ownerId = tenant.ownerId || (user ? user.uid : 'demo-user-1');
    const now = new Date().toISOString();
    const billNumber = generateNextPgBillNumber(billingMonth, pgState.pgBills);
    const deterministicId = `pgbill_${pgId}_${tenant.id}_${billingMonth}`;

    const billDoc = {
      billNumber,
      ownerId,
      pgId,
      pgName: pg.name,
      roomId: tenant.roomId || null,
      roomNumber: tenant.roomNumber || (room ? room.roomNumber : '—'),
      bedId: tenant.bedId || null,
      bedNumber: tenant.bedNumber || (bed ? bed.bedNumber : '—'),
      pgTenantId: tenant.id,
      tenantAuthUid: tenant.tenantAuthUid || null,
      tenantName: tenant.name,
      tenantMobile: tenant.mobile || tenant.mobileNumber || '',
      tenantEmail: tenant.email || '',
      sharingType: planForMonth.sharingType || tenant.sharingType || (room ? (room.sharingName || room.sharingType) : '—'),
      foodPreference: planForMonth.foodPreference || tenant.foodPreference || 'Not Specified',
      applicableMonthlyRent: currentRent,
      rentConfigReference: planForMonth.rentConfigReference || tenant.rentConfigReference || null,
      rentConfigVersion: planForMonth.rentConfigVersion ?? tenant.rentConfigVersion ?? null,
      prorationDetails: planForMonth.prorationDetails || null,
      billingMonth,
      billDate,
      dueDate,
      currentRent,
      transferAdjustmentApplied,
      transferAdjustmentIds: pendingPositiveAdjs.map(a => a.id),
      previousDue: prevDueMeta.previousDue,
      previousDueSourceBillIds: prevDueMeta.sourceBillIds,
      advanceCreditApplied,
      advanceCreditIds: appliedCredits.map(x => x.credit.id),
      totalPayable,
      paidAmount: 0,
      remainingAmount: totalPayable,
      paymentStatus: totalPayable === 0 ? 'paid' : 'unpaid',
      status: 'active',
      createdAt: now,
      updatedAt: now
    };

    const ledgerEntriesToAdd = [
      ...pendingPositiveAdjs.map(a => ({
        ownerId,
        pgId,
        pgTenantId: tenant.id,
        tenantAuthUid: tenant.tenantAuthUid || null,
        transferId: a.transferId || null,
        billId: deterministicId,
        billNumber,
        adjustmentId: a.id,
        transactionType: 'transfer_prorated_adjustment_applied',
        amount: Number(a.amount || 0),
        transactionDate: billDate,
        paymentMethod: 'Transfer Adjustment',
        transactionReference: a.transferNumber || a.id,
        status: 'applied',
        effectiveMonth: billingMonth,
        notes: `Prorated transfer rent adjustment (${a.billingMonth}) applied in ${billingMonth} bill (${billNumber})`,
        createdAt: now
      })),
      ...appliedCredits.map(x => ({
        ownerId,
        pgId,
        pgTenantId: tenant.id,
        tenantAuthUid: tenant.tenantAuthUid || null,
        transferId: x.credit.transferId || null,
        billId: deterministicId,
        billNumber,
        creditId: x.credit.id,
        transactionType: 'transfer_advance_credit_applied',
        amount: x.appliedAmount,
        transactionDate: billDate,
        paymentMethod: 'Advance Credit',
        transactionReference: x.credit.transferNumber || x.credit.id,
        status: 'applied',
        effectiveMonth: billingMonth,
        notes: `Transfer excess advance credit adjusted in ${billingMonth} bill (${billNumber})`,
        createdAt: now
      }))
    ];

    const fbDb = getDb();
    let createdBill;

    if (user && !isDemo() && fbDb) {
      const billRef = fbDb.collection('pg_bills').doc(deterministicId);
      await fbDb.runTransaction(async (tx) => {
        const snap = await tx.get(billRef);
        if (snap.exists) {
          throw new Error(`Monthly bill already exists for ${tenant.name} (${billingMonth}).`);
        }
        // Atomically verify & lock each pending transfer adjustment before applying
        const verifiedAdjRefs = [];
        for (const a of pendingPositiveAdjs) {
          const aRef = fbDb.collection('pg_transfer_adjustments').doc(a.id);
          const aSnap = await tx.get(aRef);
          if (!aSnap.exists || aSnap.data().status !== 'pending') {
            throw new Error(`Transfer adjustment ${a.id} is already applied or unavailable.`);
          }
          verifiedAdjRefs.push({ ref: aRef, item: a });
        }
        // Atomically verify & lock each advance credit before applying
        const verifiedCreditRefs = [];
        for (const x of appliedCredits) {
          const cRef = fbDb.collection('pg_advance_credits').doc(x.credit.id);
          const cSnap = await tx.get(cRef);
          if (!cSnap.exists || cSnap.data().status !== 'available') {
            throw new Error(`Advance credit ${x.credit.id} is already applied or unavailable.`);
          }
          verifiedCreditRefs.push({ ref: cRef, item: x });
        }
        tx.set(billRef, billDoc);
        for (const va of verifiedAdjRefs) {
          tx.update(va.ref, {
            status: 'applied',
            appliedBillId: deterministicId,
            appliedBillNumber: billNumber,
            appliedBillingMonth: billingMonth,
            appliedAt: now
          });
        }
        for (const vc of verifiedCreditRefs) {
          tx.update(vc.ref, {
            status: 'applied',
            appliedBillId: deterministicId,
            appliedBillNumber: billNumber,
            appliedBillingMonth: billingMonth,
            appliedAmount: vc.item.appliedAmount,
            appliedAdvanceSlice: vc.item.appliedAdvanceSlice,
            appliedAt: now
          });
        }
        if (advanceUtilizedFromCredits > 0) {
          tx.update(fbDb.collection('pg_tenants').doc(tenant.id), {
            advanceUtilizedAmount: Number(tenant.advanceUtilizedAmount || 0) + advanceUtilizedFromCredits,
            updatedAt: now
          });
        }
        for (const le of ledgerEntriesToAdd) {
          const leRef = fbDb.collection('pg_financial_ledger').doc();
          tx.set(leRef, le);
          le._id = leRef.id;
        }
      });
      createdBill = { id: deterministicId, ...billDoc };
    } else {
      pendingPositiveAdjs.forEach(a => {
        const aIdx = (pgState.pgTransferAdjustments || []).findIndex(x => x.id === a.id);
        if (aIdx === -1 || pgState.pgTransferAdjustments[aIdx].status !== 'pending') {
          throw new Error(`Transfer adjustment ${a.id} is already applied or unavailable.`);
        }
        pgState.pgTransferAdjustments[aIdx] = {
          ...pgState.pgTransferAdjustments[aIdx],
          status: 'applied',
          appliedBillId: deterministicId,
          appliedBillNumber: billNumber,
          appliedBillingMonth: billingMonth,
          appliedAt: now
        };
      });
      appliedCredits.forEach(x => {
        const cIdx = (pgState.pgAdvanceCredits || []).findIndex(c => c.id === x.credit.id);
        if (cIdx === -1 || pgState.pgAdvanceCredits[cIdx].status !== 'available') {
          throw new Error(`Advance credit ${x.credit.id} is already applied or unavailable.`);
        }
        pgState.pgAdvanceCredits[cIdx] = {
          ...pgState.pgAdvanceCredits[cIdx],
          status: 'applied',
          appliedBillId: deterministicId,
          appliedBillNumber: billNumber,
          appliedBillingMonth: billingMonth,
          appliedAmount: x.appliedAmount,
          appliedAdvanceSlice: x.appliedAdvanceSlice,
          appliedAt: now
        };
      });
      createdBill = { id: deterministicId, ...billDoc };
    }

    pendingPositiveAdjs.forEach(a => {
      const aIdx = (pgState.pgTransferAdjustments || []).findIndex(x => x.id === a.id);
      if (aIdx !== -1) {
        pgState.pgTransferAdjustments[aIdx] = {
          ...pgState.pgTransferAdjustments[aIdx],
          status: 'applied',
          appliedBillId: deterministicId,
          appliedBillNumber: billNumber,
          appliedBillingMonth: billingMonth,
          appliedAt: now
        };
      }
    });
    appliedCredits.forEach(x => {
      const cIdx = (pgState.pgAdvanceCredits || []).findIndex(c => c.id === x.credit.id);
      if (cIdx !== -1) {
        pgState.pgAdvanceCredits[cIdx] = {
          ...pgState.pgAdvanceCredits[cIdx],
          status: 'applied',
          appliedBillId: deterministicId,
          appliedBillNumber: billNumber,
          appliedBillingMonth: billingMonth,
          appliedAmount: x.appliedAmount,
          appliedAdvanceSlice: x.appliedAdvanceSlice,
          appliedAt: now
        };
      }
    });
    ledgerEntriesToAdd.forEach(le => {
      const id = le._id || `pgled_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const cleanLe = { ...le, id };
      delete cleanLe._id;
      if (!pgState.pgFinancialLedger.some(x => x.id === cleanLe.id)) pgState.pgFinancialLedger.push(cleanLe);
    });
    if (advanceUtilizedFromCredits > 0) {
      const tIdx = pgState.pgTenants.findIndex(t => t.id === tenant.id);
      if (tIdx !== -1) {
        const curUtil = Number(pgState.pgTenants[tIdx].advanceUtilizedAmount || 0);
        pgState.pgTenants[tIdx] = { ...pgState.pgTenants[tIdx], advanceUtilizedAmount: curUtil + advanceUtilizedFromCredits };
      }
    }

    if (!pgState.pgBills.some(b => b.id === createdBill.id)) {
      pgState.pgBills.push(createdBill);
    }
    notifyRender();
    return createdBill;
  }

  async function generateBulkPgBills(payload) {
    const pgId = payload.pgId || getActivePgId();
    const billingMonth = validateBillingMonth(payload.billingMonth);
    const eligible = getEligiblePgTenantsForBilling(pgId);
    const targetTenants = Array.isArray(payload.tenantIds) && payload.tenantIds.length > 0
      ? eligible.filter(t => payload.tenantIds.includes(t.id))
      : eligible;

    const generated = [];
    const skippedExisting = [];

    for (const tenant of targetTenants) {
      const already = (pgState.pgBills || []).find(
        b => b.pgTenantId === tenant.id && b.billingMonth === billingMonth && b.status !== 'cancelled'
      );
      if (already) {
        skippedExisting.push({ tenantId: tenant.id, tenantName: tenant.name, billNumber: already.billNumber });
        continue;
      }
      const created = await generatePgBillForTenant({
        pgId,
        pgTenantId: tenant.id,
        billingMonth,
        billDate: payload.billDate,
        dueDate: payload.dueDate
      });
      generated.push(created);
    }

    return { generated, skippedExisting, eligibleCount: targetTenants.length };
  }

  async function recordPgBillPayment(payload) {
    const billId = payload.pgBillId;
    const rawTarget = (pgState.pgBills || []).find(b => b.id === billId);
    if (!rawTarget) throw new Error('Monthly PG bill not found.');

    const amount = Number(payload.amount) || 0;
    if (amount <= 0) throw new Error('Payment amount must be greater than ₹0.');

    const idempotencyKey = payload.idempotencyKey ? String(payload.idempotencyKey).trim() : null;
    if (idempotencyKey && (pgState.pgPayments || []).some(p => p.idempotencyKey === idempotencyKey)) {
      throw new Error('Duplicate payment submission detected and blocked.');
    }

    const paymentDate = String(payload.paymentDate || new Date().toISOString().split('T')[0]).trim();
    const validatedMethod = validatePaymentMethodAndRef(
      payload.paymentMethod || 'UPI',
      payload.transactionReference,
      amount,
      'Monthly Rent Payment'
    );
    const notes = String(payload.notes || '').trim() || null;

    // Decorate tenant's bills chronologically to find unpaid balances & FIFO allocations
    const tenantBillsRaw = (pgState.pgBills || []).filter(b => b.pgTenantId === rawTarget.pgTenantId && b.status !== 'cancelled');
    const decoratedBills = decoratePgBillsForTenant(tenantBillsRaw);
    const decoratedTarget = decoratedBills.find(b => b.id === billId);
    if (!decoratedTarget) throw new Error('Unable to resolve target bill balance.');

    if (decoratedTarget.remainingAmount <= 0) {
      throw new Error(`Bill ${rawTarget.billNumber} is already fully paid.`);
    }
    if (amount > decoratedTarget.remainingAmount) {
      throw new Error(`Payment amount (₹${amount.toLocaleString('en-IN')}) exceeds remaining balance (₹${decoratedTarget.remainingAmount.toLocaleString('en-IN')}).`);
    }

    // Allocate chronologically oldest-first up to target bill
    const targetIdx = decoratedBills.findIndex(b => b.id === billId);
    const eligibleToPay = decoratedBills.slice(0, targetIdx + 1).filter(b => b.currentBillRemaining > 0 || b.id === billId);

    let leftToAllocate = amount;
    const billMutations = [];

    for (const decBill of eligibleToPay) {
      if (leftToAllocate <= 0) break;
      const isOldestWithPriorOpening = decBill.id === decoratedBills[0].id && decBill.previousDueRemaining > 0;
      const maxCapForThisDoc = isOldestWithPriorOpening
        ? (decBill.currentBillRemaining + decBill.previousDueRemaining)
        : decBill.currentBillRemaining;
      const slice = Math.min(leftToAllocate, maxCapForThisDoc);
      if (slice <= 0) continue;

      leftToAllocate -= slice;
      const origDoc = tenantBillsRaw.find(b => b.id === decBill.id);
      const nextPaid = Number(origDoc.paidAmount || 0) + slice;
      const targetCap = (origDoc.id === decoratedBills[0].id) ? decBill.totalPayable : decBill.netCurrentRent;
      const nextRemaining = Math.max(0, targetCap - nextPaid);
      const nextStatus = nextRemaining === 0 ? 'paid' : 'partial';

      billMutations.push({
        billId: origDoc.id,
        billNumber: origDoc.billNumber,
        billingMonth: origDoc.billingMonth,
        allocatedAmount: slice,
        nextPaidAmount: nextPaid,
        nextRemainingAmount: nextRemaining,
        nextPaymentStatus: nextStatus
      });
    }

    // Fallback safety: if leftToAllocate remained due to first-bill carry structure, apply to target bill directly
    if (leftToAllocate > 0 && billMutations.length === 0) {
      const nextPaid = Number(rawTarget.paidAmount || 0) + amount;
      const nextRem = Math.max(0, Number(rawTarget.totalPayable || 0) - nextPaid);
      billMutations.push({
        billId: rawTarget.id,
        billNumber: rawTarget.billNumber,
        billingMonth: rawTarget.billingMonth,
        allocatedAmount: amount,
        nextPaidAmount: nextPaid,
        nextRemainingAmount: nextRem,
        nextPaymentStatus: nextRem === 0 ? 'paid' : 'partial'
      });
    }

    const now = new Date().toISOString();
    const receiptNumber = generateNextPgReceiptNumber(pgState.pgPayments);
    const remainingAfterPayment = Math.max(0, decoratedTarget.remainingAmount - amount);

    const paymentDoc = {
      receiptNumber,
      ownerId: rawTarget.ownerId,
      pgId: rawTarget.pgId,
      roomId: rawTarget.roomId || null,
      roomNumber: rawTarget.roomNumber || '—',
      bedId: rawTarget.bedId || null,
      bedNumber: rawTarget.bedNumber || '—',
      pgTenantId: rawTarget.pgTenantId,
      tenantName: rawTarget.tenantName,
      tenantAuthUid: rawTarget.tenantAuthUid || null,
      pgBillId: rawTarget.id,
      billNumber: rawTarget.billNumber,
      paymentCategory: 'monthly_rent',
      billingPeriod: rawTarget.billingMonth,
      sharingType: rawTarget.sharingType || '—',
      foodPreference: rawTarget.foodPreference || 'Not Specified',
      expectedAmount: decoratedTarget.totalPayable,
      amount,
      remainingBalanceAfterPayment: remainingAfterPayment,
      paymentDate,
      paymentMethod: validatedMethod.paymentMethod,
      transactionReference: validatedMethod.transactionReference,
      paymentStatusAtTime: remainingAfterPayment === 0 ? 'paid' : 'partial',
      allocations: billMutations.map(m => ({ billId: m.billId, billNumber: m.billNumber, billingMonth: m.billingMonth, amount: m.allocatedAmount })),
      idempotencyKey,
      notes: notes || `Monthly rent payment for ${rawTarget.billingMonth}`,
      createdAt: now
    };

    const user = getAuthUser();
    const fbDb = getDb();
    let createdPayment;

    if (user && !isDemo() && fbDb) {
      const payRef = fbDb.collection('pg_payments').doc();
      await fbDb.runTransaction(async (tx) => {
        const liveSnaps = [];
        for (const m of billMutations) {
          const bRef = fbDb.collection('pg_bills').doc(m.billId);
          const snap = await tx.get(bRef);
          if (!snap.exists) throw new Error(`Bill ${m.billNumber} no longer exists.`);
          liveSnaps.push({ ref: bRef, data: snap.data(), mutation: m });
        }

        // Concurrency guard: verify live bill capacity has not already been consumed
        for (const item of liveSnaps) {
          const cap = Number(item.data.totalPayable || item.data.currentRent || 0);
          const livePaid = Number(item.data.paidAmount || 0);
          if (livePaid + item.mutation.allocatedAmount > cap) {
            throw new Error(`Concurrent payment conflict on bill ${item.mutation.billNumber}. Refresh and verify remaining balance.`);
          }
        }

        tx.set(payRef, paymentDoc);
        for (const item of liveSnaps) {
          tx.update(item.ref, {
            paidAmount: item.mutation.nextPaidAmount,
            remainingAmount: item.mutation.nextRemainingAmount,
            paymentStatus: item.mutation.nextPaymentStatus,
            updatedAt: now
          });
        }
      });
      createdPayment = { id: payRef.id, ...paymentDoc };
    } else {
      createdPayment = { id: `pgpay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, ...paymentDoc };
    }

    // Apply local state updates cleanly without mutating immutable currentRent/previousDue snapshots
    billMutations.forEach(m => {
      const idx = pgState.pgBills.findIndex(b => b.id === m.billId);
      if (idx !== -1) {
        pgState.pgBills[idx] = {
          ...pgState.pgBills[idx],
          paidAmount: m.nextPaidAmount,
          remainingAmount: m.nextRemainingAmount,
          paymentStatus: m.nextPaymentStatus,
          updatedAt: now
        };
      }
    });

    if (!pgState.pgPayments.some(p => p.id === createdPayment.id)) {
      pgState.pgPayments.push(createdPayment);
    }

    notifyRender();
    const updatedDecorated = decoratePgBillsForTenant(
      pgState.pgBills.filter(b => b.pgTenantId === rawTarget.pgTenantId)
    ).find(b => b.id === billId);

    return { bill: updatedDecorated || pgState.pgBills.find(b => b.id === billId), payment: createdPayment };
  }

  function isPgSubmittedPayment(payment) {
    if (!payment) return false;
    if (String(payment.billId || '').startsWith('pgbill_')) return true;
    if ((pgState.pgBills || []).some(b => b.id === payment.billId)) return true;
    if ((pgState.pgTenants || []).some(t => t.id === payment.tenantId)) return true;
    if ((pgState.pgProperties || []).some(pg => pg.id === payment.propertyId)) return true;
    return false;
  }

  function getPendingPgPayments(pgIdFilter = 'all', callerOptions = {}) {
    const user = getAuthUser();
    const callerOwnerId = callerOptions.ownerId || (user ? user.uid : null);
    const resolvedPg = pgIdFilter && pgIdFilter !== 'all' ? pgIdFilter : 'all';

    const billMap = new Map((pgState.pgBills || []).map(b => [b.id, b]));
    const tenantMap = new Map((pgState.pgTenants || []).map(t => [t.id, t]));
    const pgMap = new Map((pgState.pgProperties || []).map(pg => [pg.id, pg]));

    return (pgState.legacyPayments || [])
      .filter(p => {
        if (!p || String(p.status || '').toLowerCase() !== 'pending') return false;
        if (!isPgSubmittedPayment(p)) return false;
        if (!isDemo() && callerOwnerId && p.ownerId && p.ownerId !== callerOwnerId) return false;
        const bill = billMap.get(p.billId);
        const tenant = tenantMap.get(p.tenantId);
        const pgId = p.propertyId || (bill && bill.pgId) || (tenant && tenant.pgId) || '';
        if (resolvedPg !== 'all' && pgId !== resolvedPg) return false;
        return true;
      })
      .map(p => {
        const bill = billMap.get(p.billId) || null;
        const tenant = tenantMap.get(p.tenantId) || null;
        const pgId = p.propertyId || (bill && bill.pgId) || (tenant && tenant.pgId) || '';
        const pg = pgMap.get(pgId) || null;
        const rawMethod = String(p.paymentMethod || 'upi').toLowerCase();
        const methodLabel = rawMethod === 'upi'
          ? 'UPI'
          : rawMethod === 'cash'
            ? 'Cash'
            : (rawMethod === 'bank_transfer' || rawMethod === 'bank transfer')
              ? 'Bank Transfer'
              : 'Other';
        return {
          ...p,
          pgId,
          pgName: (pg && pg.name) || (bill && bill.pgName) || (tenant && tenant.pgName) || 'PG Property',
          tenantName: (tenant && tenant.name) || (bill && bill.tenantName) || 'PG Tenant',
          roomNumber: (bill && bill.roomNumber) || (tenant && tenant.roomNumber) || '—',
          bedNumber: (bill && bill.bedNumber) || (tenant && tenant.bedNumber) || '—',
          billNumber: (bill && bill.billNumber) || p.billId || '—',
          billingMonth: (bill && bill.billingMonth) || '',
          billRemainingAmount: bill ? Number(bill.remainingAmount || 0) : null,
          billTotalPayable: bill ? Number(bill.totalPayable || 0) : null,
          paymentMethodLabel: methodLabel,
          transactionReference: String(p.transactionId || p.transactionReference || '').trim(),
          amount: Number(p.amount ?? p.amountPaid ?? 0),
          submittedAt: p.submittedAt || p.createdAt || ''
        };
      })
      .sort((a, b) => String(b.submittedAt || b.createdAt || '').localeCompare(String(a.submittedAt || a.createdAt || '')));
  }

  async function approvePendingPgPayment(paymentId, callerOptions = {}) {
    if (!paymentId) throw new Error('Payment submission ID is required.');
    const subIdx = (pgState.legacyPayments || []).findIndex(p => p.id === paymentId);
    if (subIdx === -1) throw new Error('Submitted payment record not found.');
    const submission = pgState.legacyPayments[subIdx];

    if (!isPgSubmittedPayment(submission)) {
      throw new Error('This payment does not belong to PG Management.');
    }

    const user = getAuthUser();
    const callerOwnerId = callerOptions.ownerId || (user ? user.uid : 'demo-user-1');
    if (!isDemo() && callerOwnerId && submission.ownerId && submission.ownerId !== callerOwnerId) {
      throw new Error('Unauthorized: Only the PG owner can approve this payment.');
    }
    if (String(submission.status || '').toLowerCase() !== 'pending') {
      throw new Error(`Payment is already ${submission.status}. Duplicate approval is not allowed.`);
    }

    const billId = submission.billId;
    const rawTarget = (pgState.pgBills || []).find(b => b.id === billId);
    if (!rawTarget) throw new Error('Related PG monthly bill not found.');
    if (!isDemo() && callerOwnerId && rawTarget.ownerId && rawTarget.ownerId !== callerOwnerId) {
      throw new Error('Unauthorized: Bill ownership mismatch.');
    }

    const amount = Math.round(Number(submission.amount ?? submission.amountPaid ?? 0) * 100) / 100;
    if (amount <= 0) throw new Error('Payment amount must be greater than ₹0.');

    const idempotencyKey = `tenant_submission_${paymentId}`;
    if ((pgState.pgPayments || []).some(p => p.sourcePaymentSubmissionId === paymentId || p.idempotencyKey === idempotencyKey)) {
      throw new Error('This payment submission has already been approved and allocated.');
    }

    const txRef = String(submission.transactionId || submission.transactionReference || '').trim();
    if (txRef) {
      const dupUtr = (pgState.pgPayments || []).some(p =>
        p.pgTenantId === rawTarget.pgTenantId &&
        p.paymentCategory === 'monthly_rent' &&
        String(p.transactionReference || '').trim().toLowerCase() === txRef.toLowerCase()
      );
      if (dupUtr) {
        throw new Error(`Duplicate UTR/Reference "${txRef}" has already been approved for this tenant.`);
      }
    }

    const rawMethod = String(submission.paymentMethod || 'upi').toLowerCase();
    const methodLabel = rawMethod === 'upi'
      ? 'UPI'
      : rawMethod === 'cash'
        ? 'Cash'
        : (rawMethod === 'bank_transfer' || rawMethod === 'bank transfer')
          ? 'Bank Transfer'
          : 'Other';
    const validatedMethod = validatePaymentMethodAndRef(
      methodLabel,
      txRef,
      amount,
      'Tenant App Payment Approval'
    );

    const tenantBillsRaw = (pgState.pgBills || []).filter(b => b.pgTenantId === rawTarget.pgTenantId && b.status !== 'cancelled');
    const decoratedBills = decoratePgBillsForTenant(tenantBillsRaw);
    const decoratedTarget = decoratedBills.find(b => b.id === billId);
    if (!decoratedTarget) throw new Error('Unable to resolve target bill balance.');
    if (decoratedTarget.remainingAmount <= 0) {
      throw new Error(`Bill ${rawTarget.billNumber} is already fully paid.`);
    }
    if (amount > decoratedTarget.remainingAmount) {
      throw new Error(`Submitted amount (₹${amount.toLocaleString('en-IN')}) exceeds remaining bill balance (₹${decoratedTarget.remainingAmount.toLocaleString('en-IN')}).`);
    }

    const targetIdx = decoratedBills.findIndex(b => b.id === billId);
    const eligibleToPay = decoratedBills.slice(0, targetIdx + 1).filter(b => b.currentBillRemaining > 0 || b.id === billId);
    let leftToAllocate = amount;
    const billMutations = [];

    for (const decBill of eligibleToPay) {
      if (leftToAllocate <= 0) break;
      const isOldestWithPriorOpening = decBill.id === decoratedBills[0].id && decBill.previousDueRemaining > 0;
      const maxCapForThisDoc = isOldestWithPriorOpening
        ? (decBill.currentBillRemaining + decBill.previousDueRemaining)
        : decBill.currentBillRemaining;
      const slice = Math.min(leftToAllocate, maxCapForThisDoc);
      if (slice <= 0) continue;

      leftToAllocate -= slice;
      const origDoc = tenantBillsRaw.find(b => b.id === decBill.id);
      const nextPaid = Number(origDoc.paidAmount || 0) + slice;
      const targetCap = (origDoc.id === decoratedBills[0].id) ? decBill.totalPayable : decBill.netCurrentRent;
      const nextRemaining = Math.max(0, targetCap - nextPaid);
      const nextStatus = nextRemaining === 0 ? 'paid' : 'partial';

      billMutations.push({
        billId: origDoc.id,
        billNumber: origDoc.billNumber,
        billingMonth: origDoc.billingMonth,
        allocatedAmount: slice,
        nextPaidAmount: nextPaid,
        nextRemainingAmount: nextRemaining,
        nextPaymentStatus: nextStatus
      });
    }

    if (leftToAllocate > 0 && billMutations.length === 0) {
      const nextPaid = Number(rawTarget.paidAmount || 0) + amount;
      const nextRem = Math.max(0, Number(rawTarget.totalPayable || 0) - nextPaid);
      billMutations.push({
        billId: rawTarget.id,
        billNumber: rawTarget.billNumber,
        billingMonth: rawTarget.billingMonth,
        allocatedAmount: amount,
        nextPaidAmount: nextPaid,
        nextRemainingAmount: nextRem,
        nextPaymentStatus: nextRem === 0 ? 'paid' : 'partial'
      });
    }

    const now = new Date().toISOString();
    const paymentDate = String((submission.submittedAt || now).split('T')[0]);
    const receiptNumber = generateNextPgReceiptNumber(pgState.pgPayments);
    const remainingAfterPayment = Math.max(0, decoratedTarget.remainingAmount - amount);

    const pgPaymentDoc = {
      receiptNumber,
      ownerId: rawTarget.ownerId,
      pgId: rawTarget.pgId,
      roomId: rawTarget.roomId || null,
      roomNumber: rawTarget.roomNumber || '—',
      bedId: rawTarget.bedId || null,
      bedNumber: rawTarget.bedNumber || '—',
      pgTenantId: rawTarget.pgTenantId,
      tenantName: rawTarget.tenantName,
      tenantAuthUid: rawTarget.tenantAuthUid || submission.tenantAuthUid || null,
      pgBillId: rawTarget.id,
      billNumber: rawTarget.billNumber,
      paymentCategory: 'monthly_rent',
      billingPeriod: rawTarget.billingMonth,
      sharingType: rawTarget.sharingType || '—',
      foodPreference: rawTarget.foodPreference || 'Not Specified',
      expectedAmount: decoratedTarget.totalPayable,
      amount,
      remainingBalanceAfterPayment: remainingAfterPayment,
      paymentDate,
      paymentMethod: validatedMethod.paymentMethod,
      transactionReference: validatedMethod.transactionReference,
      paymentStatusAtTime: remainingAfterPayment === 0 ? 'paid' : 'partial',
      allocations: billMutations.map(m => ({ billId: m.billId, billNumber: m.billNumber, billingMonth: m.billingMonth, amount: m.allocatedAmount })),
      sourcePaymentSubmissionId: paymentId,
      idempotencyKey,
      approvedBy: callerOwnerId,
      approvedAt: now,
      notes: `Tenant App payment approved (${receiptNumber}) for ${rawTarget.billingMonth}`,
      createdAt: now
    };

    const ledgerDoc = {
      ownerId: rawTarget.ownerId,
      pgId: rawTarget.pgId,
      pgTenantId: rawTarget.pgTenantId,
      tenantAuthUid: rawTarget.tenantAuthUid || submission.tenantAuthUid || null,
      billId: rawTarget.id,
      billNumber: rawTarget.billNumber,
      sourcePaymentSubmissionId: paymentId,
      transactionType: 'monthly_rent_payment_approved',
      amount,
      transactionDate: paymentDate,
      paymentMethod: validatedMethod.paymentMethod,
      transactionReference: validatedMethod.transactionReference,
      status: 'approved',
      effectiveMonth: rawTarget.billingMonth,
      notes: `Tenant App payment approved (${receiptNumber}) for bill ${rawTarget.billNumber}`,
      createdAt: now
    };

    const fbDb = getDb();
    let createdPgPayment;
    let createdLedger;

    if (user && !isDemo() && fbDb) {
      const subRef = fbDb.collection('payments').doc(paymentId);
      const pgPayRef = fbDb.collection('pg_payments').doc();
      const ledgerRef = fbDb.collection('pg_financial_ledger').doc();
      ledgerDoc.pgPaymentId = pgPayRef.id;

      await fbDb.runTransaction(async (tx) => {
        const subSnap = await tx.get(subRef);
        if (!subSnap.exists) throw new Error('Submitted payment record no longer exists.');
        const liveSub = subSnap.data();
        if (liveSub.ownerId !== callerOwnerId) {
          throw new Error('Unauthorized: Only the PG owner can approve this payment.');
        }
        if (String(liveSub.status || '').toLowerCase() !== 'pending') {
          throw new Error(`Payment is already ${liveSub.status}. Duplicate approval is not allowed.`);
        }

        const liveSnaps = [];
        for (const m of billMutations) {
          const bRef = fbDb.collection('pg_bills').doc(m.billId);
          const snap = await tx.get(bRef);
          if (!snap.exists) throw new Error(`Bill ${m.billNumber} no longer exists.`);
          liveSnaps.push({ ref: bRef, data: snap.data(), mutation: m });
        }

        for (const item of liveSnaps) {
          const cap = Number(item.data.totalPayable || item.data.currentRent || 0);
          const livePaid = Number(item.data.paidAmount || 0);
          if (livePaid + item.mutation.allocatedAmount > cap) {
            throw new Error(`Concurrent payment conflict on bill ${item.mutation.billNumber}. Refresh and verify remaining balance.`);
          }
        }

        tx.update(subRef, {
          status: 'approved',
          verifiedAt: now,
          approvedBy: callerOwnerId,
          pgPaymentId: pgPayRef.id,
          receiptNumber,
          updatedAt: now
        });
        tx.set(pgPayRef, pgPaymentDoc);
        for (const item of liveSnaps) {
          tx.update(item.ref, {
            paidAmount: item.mutation.nextPaidAmount,
            remainingAmount: item.mutation.nextRemainingAmount,
            paymentStatus: item.mutation.nextPaymentStatus,
            updatedAt: now
          });
        }
        tx.set(ledgerRef, ledgerDoc);
      });

      createdPgPayment = { id: pgPayRef.id, ...pgPaymentDoc };
      createdLedger = { id: ledgerRef.id, ...ledgerDoc };
    } else {
      const simPayId = `pgpay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      ledgerDoc.pgPaymentId = simPayId;
      createdPgPayment = { id: simPayId, ...pgPaymentDoc };
      createdLedger = { id: `pgled_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, ...ledgerDoc };
    }

    // Update local state cleanly
    pgState.legacyPayments[subIdx] = {
      ...submission,
      status: 'approved',
      verifiedAt: now,
      approvedBy: callerOwnerId,
      pgPaymentId: createdPgPayment.id,
      receiptNumber,
      updatedAt: now
    };
    billMutations.forEach(m => {
      const idx = pgState.pgBills.findIndex(b => b.id === m.billId);
      if (idx !== -1) {
        pgState.pgBills[idx] = {
          ...pgState.pgBills[idx],
          paidAmount: m.nextPaidAmount,
          remainingAmount: m.nextRemainingAmount,
          paymentStatus: m.nextPaymentStatus,
          updatedAt: now
        };
      }
    });
    if (!pgState.pgPayments.some(p => p.id === createdPgPayment.id)) {
      pgState.pgPayments.push(createdPgPayment);
    }
    if (!pgState.pgFinancialLedger.some(l => l.id === createdLedger.id)) {
      pgState.pgFinancialLedger.push(createdLedger);
    }

    notifyRender();
    return { submission: pgState.legacyPayments[subIdx], payment: createdPgPayment, ledger: createdLedger };
  }

  async function rejectPendingPgPayment(paymentId, reason, callerOptions = {}) {
    if (!paymentId) throw new Error('Payment submission ID is required.');
    const trimmedReason = String(reason || '').trim();
    if (!trimmedReason) throw new Error('Please enter a rejection reason.');

    const subIdx = (pgState.legacyPayments || []).findIndex(p => p.id === paymentId);
    if (subIdx === -1) throw new Error('Submitted payment record not found.');
    const submission = pgState.legacyPayments[subIdx];

    if (!isPgSubmittedPayment(submission)) {
      throw new Error('This payment does not belong to PG Management.');
    }

    const user = getAuthUser();
    const callerOwnerId = callerOptions.ownerId || (user ? user.uid : 'demo-user-1');
    if (!isDemo() && callerOwnerId && submission.ownerId && submission.ownerId !== callerOwnerId) {
      throw new Error('Unauthorized: Only the PG owner can reject this payment.');
    }
    if (String(submission.status || '').toLowerCase() !== 'pending') {
      throw new Error(`Payment is already ${submission.status} and cannot be rejected.`);
    }

    const now = new Date().toISOString();
    const fbDb = getDb();
    if (user && !isDemo() && fbDb) {
      const subRef = fbDb.collection('payments').doc(paymentId);
      await fbDb.runTransaction(async (tx) => {
        const subSnap = await tx.get(subRef);
        if (!subSnap.exists) throw new Error('Submitted payment record no longer exists.');
        const liveSub = subSnap.data();
        if (liveSub.ownerId !== callerOwnerId) {
          throw new Error('Unauthorized: Only the PG owner can reject this payment.');
        }
        if (String(liveSub.status || '').toLowerCase() !== 'pending') {
          throw new Error(`Payment is already ${liveSub.status} and cannot be rejected.`);
        }
        tx.update(subRef, {
          status: 'rejected',
          rejectionReason: trimmedReason,
          rejectedAt: now,
          rejectedBy: callerOwnerId,
          updatedAt: now
        });
      });
    }

    pgState.legacyPayments[subIdx] = {
      ...submission,
      status: 'rejected',
      rejectionReason: trimmedReason,
      rejectedAt: now,
      rejectedBy: callerOwnerId,
      updatedAt: now
    };
    notifyRender();
    return pgState.legacyPayments[subIdx];
  }

  function getPgBillPayments(billId) {
    return (pgState.pgPayments || [])
      .filter(p =>
        p.paymentCategory === 'monthly_rent' &&
        (p.pgBillId === billId || (Array.isArray(p.allocations) && p.allocations.some(a => a.billId === billId)))
      )
      .slice()
      .sort((a, b) => (b.createdAt || b.paymentDate || '').localeCompare(a.createdAt || a.paymentDate || ''));
  }

  function getPgTenantBills(pgTenantId) {
    const raw = (pgState.pgBills || []).filter(b => b.pgTenantId === pgTenantId && b.status !== 'cancelled');
    return decoratePgBillsForTenant(raw);
  }

  function computePgBillingSummary(pgId, billingMonthFilter) {
    const targetPgId = pgId === 'all' ? null : (pgId || getActivePgId());
    const allBills = (pgState.pgBills || []).filter(b => (targetPgId ? b.pgId === targetPgId : true) && b.status !== 'cancelled');
    const decoratedAll = decorateAllPgBills(allBills);

    const monthVal = billingMonthFilter && billingMonthFilter !== 'all' ? billingMonthFilter : null;
    const filtered = monthVal ? decoratedAll.filter(b => b.billingMonth === monthVal) : decoratedAll;

    const totalRentBilled = filtered.reduce((s, b) => s + (Number(b.currentRent) || 0), 0);
    const totalPreviousDue = filtered.reduce((s, b) => s + (Number(b.previousDue) || 0), 0);
    const totalPayable = filtered.reduce((s, b) => s + (Number(b.totalPayable) || 0), 0);

    // Avoid double-counting carried-forward dues when summing across ALL months
    const totalCollected = monthVal
      ? filtered.reduce((s, b) => s + (Number(b.totalPaymentAllocated) || 0), 0)
      : decoratedAll.reduce((s, b) => s + (Number(b.currentBillPaid) || 0), 0);

    const totalOutstanding = monthVal
      ? filtered.reduce((s, b) => s + (Number(b.remainingAmount) || 0), 0)
      : decoratedAll.reduce((s, b) => s + (Number(b.currentBillRemaining) || 0), 0);

    const paidCount = filtered.filter(b => b.paymentStatus === 'paid').length;
    const partialCount = filtered.filter(b => b.paymentStatus === 'partial').length;
    const unpaidCount = filtered.filter(b => b.paymentStatus === 'unpaid').length;

    // Separate Advance Rent & Security Deposits strictly from Monthly Rent!
    const pgTenants = (pgState.pgTenants || []).filter(t => (targetPgId ? t.pgId === targetPgId : true) && (t.status === 'active' || !t.status));
    const advanceRentReceived = pgTenants.reduce((s, t) => s + (Number(t.advancePaidAmount) || 0), 0);
    const totalSecurityDepositsHeld = pgTenants.reduce((s, t) => s + (Number(t.securityDepositPaidAmount) || 0), 0);
    const monthlyRentCollectedAllTime = (pgState.pgPayments || [])
      .filter(p => (targetPgId ? p.pgId === targetPgId : true) && p.paymentCategory === 'monthly_rent')
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);

    return {
      totalBills: filtered.length,
      totalRentBilled,
      totalPreviousDue,
      totalPayable,
      totalCollected,
      totalOutstanding,
      paidCount,
      partialCount,
      unpaidCount,
      monthlyRentCollectedAllTime,
      advanceRentReceived,
      totalSecurityDepositsHeld,
      decoratedBills: filtered
    };
  }

  // =========================================================================
  // PHASE 6: SAME-DAY PRO-RATA BED TRANSFER & FINANCIAL SETTLEMENT ENGINE
  // =========================================================================
  function getDaysInCalendarMonth(year, month) {
    return new Date(Number(year), Number(month), 0).getDate();
  }

  function pad2Digits(n) {
    return String(n).padStart(2, '0');
  }

  function computeNextBillingMonthFromDate(rawDateStr) {
    const clean = String(rawDateStr || new Date().toISOString().split('T')[0]).trim();
    const mMatch = clean.match(/^(\d{4})-(0[1-9]|1[0-2])/);
    if (!mMatch) {
      throw new Error('Please select a valid transfer date (YYYY-MM-DD).');
    }
    const year = Number(mMatch[1]);
    const month = Number(mMatch[2]);
    return month === 12
      ? `${year + 1}-01`
      : `${year}-${String(month + 1).padStart(2, '0')}`;
  }

  /**
   * Decimal-safe same-day pro-rata rent breakdown for a calendar month.
   * Convention (consistent inclusive split):
   * - Old-rate period: Day 1 to Day (transferDay - 1) -> oldDays = transferDay - 1 days
   * - New-rate period: Transfer Date (transferDay) to Month End -> newDays = totalDays - oldDays days
   * Rounding policy: Round per segment in whole INR using exact numerator arithmetic.
   */
  function computeProratedRentBreakdown({ transferDate, oldMonthlyRent, newMonthlyRent }) {
    const clean = String(transferDate || '').trim();
    const m = clean.match(/^(\d{4})-(0[1-9]|1[0-2])-(\d{2})$/);
    if (!m) {
      throw new Error('Please enter a valid transfer date in YYYY-MM-DD format.');
    }
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    const totalDays = getDaysInCalendarMonth(year, month);
    if (day < 1 || day > totalDays) {
      throw new Error(`Invalid day ${day} for ${year}-${pad2Digits(month)} (month has ${totalDays} days).`);
    }

    const ym = `${year}-${pad2Digits(month)}`;
    const oldDays = day - 1;
    const newDays = totalDays - oldDays;
    const oldRent = Math.max(0, Number(oldMonthlyRent) || 0);
    const newRent = Math.max(0, Number(newMonthlyRent) || 0);

    const proratedOldRent = oldDays > 0 ? Math.round((oldRent * oldDays) / totalDays) : 0;
    const proratedNewRent = newRent === oldRent
      ? Math.max(0, oldRent - proratedOldRent)
      : (newDays > 0 ? Math.round((newRent * newDays) / totalDays) : 0);
    const proratedMonthTotal = proratedOldRent + proratedNewRent;
    const proratedDelta = newRent === oldRent ? 0 : (proratedMonthTotal - oldRent);

    return {
      billingMonth: ym,
      transferDate: clean,
      transferDay: day,
      totalDaysInMonth: totalDays,
      oldDays,
      newDays,
      oldPeriodStart: oldDays > 0 ? `${ym}-01` : null,
      oldPeriodEnd: oldDays > 0 ? `${ym}-${pad2Digits(oldDays)}` : null,
      newPeriodStart: clean,
      newPeriodEnd: `${ym}-${pad2Digits(totalDays)}`,
      oldMonthlyRent: oldRent,
      newMonthlyRent: newRent,
      proratedOldRent,
      proratedNewRent,
      proratedMonthTotal,
      proratedDelta
    };
  }

  function resolveTenantBillingPlanForMonth(tenant, billingMonth) {
    if (!tenant) {
      return {
        currentRent: 0,
        sharingType: '—',
        sharingConfigId: null,
        foodPreference: 'Not Specified',
        rentConfigReference: null,
        rentConfigVersion: null,
        prorationDetails: null
      };
    }

    const ym = validateBillingMonth(billingMonth);
    const [yNum, mNum] = ym.split('-').map(Number);
    const totalDays = getDaysInCalendarMonth(yNum, mNum);

    const transfers = (pgState.pgTransfers || [])
      .filter(t => t.pgTenantId === tenant.id && t.transferDate && t.status !== 'cancelled')
      .slice()
      .sort((a, b) => {
        const dCmp = String(a.transferDate).localeCompare(String(b.transferDate));
        if (dCmp !== 0) return dCmp;
        return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
      });

    const inMonthTransfers = transfers.filter(t => String(t.transferDate).slice(0, 7) === ym);
    if (inMonthTransfers.length > 0) {
      // Build exact day-by-day non-overlapping segments across [1 .. totalDays]
      const segments = [];
      let cursorDay = 1;
      for (let i = 0; i < inMonthTransfers.length; i++) {
        const tr = inMonthTransfers[i];
        const trDay = Math.min(totalDays, Math.max(1, Number(String(tr.transferDate).slice(8, 10)) || 1));
        if (trDay > cursorDay) {
          const daysCount = trDay - cursorDay;
          const segRent = Number(tr.previousMonthlyRent || 0);
          segments.push({
            startDate: `${ym}-${pad2Digits(cursorDay)}`,
            endDate: `${ym}-${pad2Digits(trDay - 1)}`,
            days: daysCount,
            monthlyRent: segRent,
            sharingType: tr.previousSharingType || tenant.sharingType,
            foodPreference: tr.oldFoodPreference || tenant.foodPreference,
            pgName: tr.fromPgName,
            roomNumber: tr.fromRoomNumber,
            bedNumber: tr.fromBedNumber,
            proratedAmount: Math.round((segRent * daysCount) / totalDays),
            rateRole: 'old'
          });
          cursorDay = trDay;
        }
        // Handle the last segment if this is the final transfer in this month
        const nextTr = inMonthTransfers[i + 1];
        const endDay = nextTr
          ? Math.max(cursorDay - 1, Math.min(totalDays, (Number(String(nextTr.transferDate).slice(8, 10)) || 1) - 1))
          : totalDays;
        if (endDay >= cursorDay) {
          const daysCount = endDay - cursorDay + 1;
          const segRent = Number(tr.newMonthlyRent || 0);
          segments.push({
            startDate: `${ym}-${pad2Digits(cursorDay)}`,
            endDate: `${ym}-${pad2Digits(endDay)}`,
            days: daysCount,
            monthlyRent: segRent,
            sharingType: tr.newSharingType || tenant.sharingType,
            foodPreference: tr.newFoodPreference || tenant.foodPreference,
            pgName: tr.toPgName,
            roomNumber: tr.toRoomNumber,
            bedNumber: tr.toBedNumber,
            proratedAmount: Math.round((segRent * daysCount) / totalDays),
            rateRole: 'new'
          });
          cursorDay = endDay + 1;
        }
      }

      const lastInMonth = inMonthTransfers[inMonthTransfers.length - 1];
      const distinctRents = new Set(segments.map(s => s.monthlyRent));
      const monthTotalRent = distinctRents.size === 1
        ? Number(segments[0].monthlyRent)
        : segments.reduce((sum, s) => sum + Number(s.proratedAmount || 0), 0);

      // Re-balance last segment cleanly if distinctRents.size === 1 and rounded pieces differed by ₹1
      if (distinctRents.size === 1 && segments.length > 1) {
        const sumWithoutLast = segments.slice(0, -1).reduce((s, x) => s + x.proratedAmount, 0);
        segments[segments.length - 1].proratedAmount = Math.max(0, monthTotalRent - sumWithoutLast);
      }

      return {
        currentRent: monthTotalRent,
        sharingType: lastInMonth.newSharingType || tenant.sharingType || '—',
        sharingConfigId: lastInMonth.newSharingConfigId || tenant.sharingConfigId || null,
        foodPreference: lastInMonth.newFoodPreference || tenant.foodPreference || 'Not Specified',
        rentConfigReference: lastInMonth.newRentConfigReference || tenant.rentConfigReference || null,
        rentConfigVersion: lastInMonth.newRentConfigVersion ?? tenant.rentConfigVersion ?? null,
        prorationDetails: {
          billingMonth: ym,
          totalDaysInMonth: totalDays,
          transferCount: inMonthTransfers.length,
          segments,
          proratedTotal: monthTotalRent
        }
      };
    }

    const priorTransfers = transfers.filter(t => String(t.transferDate).slice(0, 7) < ym);
    if (priorTransfers.length > 0) {
      const latestPrior = priorTransfers[priorTransfers.length - 1];
      return {
        currentRent: Number(latestPrior.newMonthlyRent ?? tenant.applicableMonthlyRent ?? 0),
        sharingType: latestPrior.newSharingType || tenant.sharingType || '—',
        sharingConfigId: latestPrior.newSharingConfigId || tenant.sharingConfigId || null,
        foodPreference: latestPrior.newFoodPreference || tenant.foodPreference || 'Not Specified',
        rentConfigReference: latestPrior.newRentConfigReference || tenant.rentConfigReference || null,
        rentConfigVersion: latestPrior.newRentConfigVersion ?? tenant.rentConfigVersion ?? null,
        prorationDetails: null
      };
    }

    const futureTransfers = transfers.filter(t => String(t.transferDate).slice(0, 7) > ym);
    if (futureTransfers.length > 0) {
      const earliestFuture = futureTransfers[0];
      return {
        currentRent: Number(earliestFuture.previousMonthlyRent ?? tenant.applicableMonthlyRent ?? 0),
        sharingType: earliestFuture.previousSharingType || tenant.sharingType || '—',
        sharingConfigId: earliestFuture.previousSharingConfigId || tenant.sharingConfigId || null,
        foodPreference: earliestFuture.oldFoodPreference || tenant.foodPreference || 'Not Specified',
        rentConfigReference: earliestFuture.previousRentConfigReference || tenant.rentConfigReference || null,
        rentConfigVersion: earliestFuture.previousRentConfigVersion ?? tenant.rentConfigVersion ?? null,
        prorationDetails: null
      };
    }

    return {
      currentRent: Number(tenant.applicableMonthlyRent ?? tenant.monthlyRent ?? tenant.rent ?? 0),
      sharingType: tenant.sharingType || '—',
      sharingConfigId: tenant.sharingConfigId || null,
      foodPreference: tenant.foodPreference || 'Not Specified',
      rentConfigReference: tenant.rentConfigReference || null,
      rentConfigVersion: tenant.rentConfigVersion ?? null,
      prorationDetails: null
    };
  }

  function computeTenantAdvanceLedger(pgTenantId) {
    const tenant = (pgState.pgTenants || []).find(t => t.id === pgTenantId);
    if (!tenant) {
      return {
        totalCollectedAdvance: 0,
        totalRefundedAdvance: 0,
        totalAppliedCredit: 0,
        availableCreditBalance: 0,
        existingAdvanceLedgerBalance: 0,
        advanceUtilized: 0,
        availableAdvanceBalance: 0,
        existingAdvanceBalance: 0,
        pendingAdjustmentCharge: 0,
        securityDepositHeld: 0
      };
    }

    const tPays = (pgState.pgPayments || []).filter(p => p.pgTenantId === pgTenantId);
    const advCollections = tPays.filter(p => p.paymentCategory === 'advance_rent' || p.paymentCategory === 'transfer_advance_collection');
    const advRefunds = tPays.filter(p => p.paymentCategory === 'transfer_advance_refund' || p.paymentCategory === 'advance_rent_refund');
    const depCollections = tPays.filter(p => p.paymentCategory === 'security_deposit');
    const depRefunds = tPays.filter(p => p.paymentCategory === 'security_deposit_refund');

    const totalCollectedAdvance = advCollections.length > 0
      ? advCollections.reduce((s, p) => s + (Number(p.amount) || 0), 0)
      : Math.max(0, Number(tenant.advancePaidAmount || 0));

    const totalRefundedAdvance = advRefunds.length > 0
      ? advRefunds.reduce((s, p) => s + (Number(p.amount) || 0), 0)
      : Math.max(0, Number(tenant.advanceRefundedAmount || 0));

    const tenantCredits = (pgState.pgAdvanceCredits || []).filter(c => c.pgTenantId === pgTenantId);
    const creditAdvancePart = (c) => (c.advanceCreditSlice !== undefined ? Math.max(0, Number(c.advanceCreditSlice || 0)) : Math.max(0, Number(c.amount || 0)));
    const availableCreditBalance = tenantCredits
      .filter(c => c.status === 'available')
      .reduce((s, c) => s + creditAdvancePart(c), 0);
    const appliedFromCredits = tenantCredits
      .filter(c => c.status === 'applied')
      .reduce((s, c) => {
        if (c.appliedAdvanceSlice !== undefined) return s + Math.max(0, Number(c.appliedAdvanceSlice) || 0);
        return s + Math.min(creditAdvancePart(c), Math.max(0, Number(c.appliedAmount ?? c.amount) || 0));
      }, 0);
    const totalAppliedCredit = Math.max(appliedFromCredits, Math.max(0, Number(tenant.advanceUtilizedAmount || 0)));

    const existingAdvanceLedgerBalance = Math.max(0, totalCollectedAdvance - totalRefundedAdvance);
    const availableAdvanceBalance = Math.max(
      0,
      existingAdvanceLedgerBalance - totalAppliedCredit - availableCreditBalance
    );

    const pendingAdjustmentCharge = (pgState.pgTransferAdjustments || [])
      .filter(a => a.pgTenantId === pgTenantId && a.status === 'pending' && a.adjustmentType === 'prorated_upgrade_charge')
      .reduce((s, a) => s + (Number(a.amount) || 0), 0);

    const depPaid = depCollections.length > 0
      ? depCollections.reduce((s, p) => s + (Number(p.amount) || 0), 0)
      : Math.max(0, Number(tenant.securityDepositPaidAmount || 0));
    const depRefunded = depRefunds.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const securityDepositHeld = Math.max(0, depPaid - depRefunded);

    return {
      totalCollectedAdvance,
      totalRefundedAdvance,
      totalAppliedCredit,
      availableCreditBalance,
      existingAdvanceLedgerBalance,
      advanceUtilized: totalAppliedCredit,
      availableAdvanceBalance,
      existingAdvanceBalance: availableAdvanceBalance,
      pendingAdjustmentCharge,
      securityDepositHeld
    };
  }

  function generateNextPgTransferNumber(existingTransfers) {
    const ym = new Date().toISOString().slice(0, 7).replace('-', '');
    const used = new Set((existingTransfers || pgState.pgTransfers || []).map(t => String(t.transferNumber || '')));
    let seq = (existingTransfers || pgState.pgTransfers || []).length + 1;
    while (used.has(`PGT-${ym}-${String(seq).padStart(4, '0')}`)) {
      seq += 1;
    }
    return `PGT-${ym}-${String(seq).padStart(4, '0')}`;
  }

  function previewPgBedTransferSettlement(payload) {
    const user = getAuthUser();
    const effectiveOwnerId = payload.ownerId || (user ? user.uid : 'demo-user-1');

    const tenant = (pgState.pgTenants || []).find(t => t.id === payload.pgTenantId);
    if (!tenant) throw new Error('Selected tenant record not found.');
    if (tenant.status && tenant.status !== 'active') {
      throw new Error(`Cannot transfer inactive tenant "${tenant.name}".`);
    }
    if (tenant.ownerId && tenant.ownerId !== effectiveOwnerId) {
      throw new Error('Unauthorized: You cannot transfer another owner\'s PG tenant.');
    }

    const fromPg = (pgState.pgProperties || []).find(p => p.id === tenant.pgId);
    if (!fromPg || (fromPg.ownerId && fromPg.ownerId !== effectiveOwnerId)) {
      throw new Error('Unauthorized: Source PG property does not belong to your account.');
    }

    const toPg = (pgState.pgProperties || []).find(p => p.id === payload.toPgId);
    if (!toPg || (toPg.ownerId && toPg.ownerId !== effectiveOwnerId)) {
      throw new Error('Unauthorized: Destination PG property not found or belongs to another owner.');
    }

    const toRoom = (pgState.pgRooms || []).find(r => r.id === payload.toRoomId && r.pgId === toPg.id);
    if (!toRoom) throw new Error('Destination room does not belong to the selected destination PG.');

    const toBed = (pgState.pgBeds || []).find(b => b.id === payload.toBedId && b.pgId === toPg.id && b.roomId === toRoom.id);
    if (!toBed) throw new Error('Destination bed not found in selected destination room.');
    if (toBed.id === tenant.bedId) {
      throw new Error('Tenant is already allocated to this bed. Please choose a different vacant bed.');
    }
    if (toBed.status !== 'vacant' || toBed.currentTenantId) {
      throw new Error(`Destination bed ${toBed.bedNumber} is not vacant (${toBed.status}). Only vacant beds can be selected.`);
    }

    const transferDate = String(payload.transferDate || new Date().toISOString().split('T')[0]).trim();
    const transferMonth = transferDate.slice(0, 7);
    const rentEffectiveDate = transferDate;
    const rentEffectiveMonth = transferMonth;
    const nextBillingMonth = computeNextBillingMonthFromDate(transferDate);

    // Current bed monthly rate as of transfer date (for pro-rata calculation & settlement)
    const existingMonthlyRent = Number(tenant.applicableMonthlyRent ?? tenant.monthlyRent ?? tenant.rent ?? 0);
    const oldFoodPreference = tenant.foodPreference || 'Not Specified';

    const destAllowedFoods = getAllowedFoodPreferences(toPg);
    const chosenFood = payload.toFoodPreference || (destAllowedFoods.includes(oldFoodPreference) ? oldFoodPreference : destAllowedFoods[0]);
    const destPlan = resolveApplicableTenantRent(toPg, toRoom, toBed, chosenFood, payload.preferredConfigId);
    const newMonthlyRent = Number(destPlan.applicableMonthlyRent || 0);

    const proration = computeProratedRentBreakdown({
      transferDate,
      oldMonthlyRent: existingMonthlyRent,
      newMonthlyRent
    });

    // Check whether current month's bill ALREADY exists (Option B immutability check)
    const existingCurrentMonthBill = (pgState.pgBills || []).find(
      b => b.pgTenantId === tenant.id && b.billingMonth === transferMonth && b.status !== 'cancelled'
    ) || null;
    const currentMonthAlreadyBilled = Boolean(existingCurrentMonthBill);
    const currentMonthProrationCharge = (currentMonthAlreadyBilled && proration.proratedDelta > 0) ? proration.proratedDelta : 0;
    const currentMonthProrationCredit = (currentMonthAlreadyBilled && proration.proratedDelta < 0) ? Math.abs(proration.proratedDelta) : 0;

    const ledger = computeTenantAdvanceLedger(tenant.id);
    const requiredAdvanceBalance = newMonthlyRent;
    const advanceShortfall = Math.max(0, requiredAdvanceBalance - ledger.availableAdvanceBalance);
    const advanceSurplus = Math.max(0, ledger.availableAdvanceBalance - requiredAdvanceBalance);

    const grossPayableComponent = advanceShortfall + currentMonthProrationCharge;
    const grossCreditComponent = advanceSurplus + currentMonthProrationCredit;
    const netSettlementDelta = grossPayableComponent - grossCreditComponent;

    let settlementCase = 'same';
    let additionalAdvanceRequired = 0;
    let excessAdvanceAmount = 0;

    if (netSettlementDelta > 0) {
      settlementCase = 'higher';
      additionalAdvanceRequired = netSettlementDelta;
    } else if (netSettlementDelta < 0) {
      settlementCase = 'lower';
      excessAdvanceAmount = Math.abs(netSettlementDelta);
    }

    const fromRoom = (pgState.pgRooms || []).find(r => r.id === tenant.roomId) || null;
    const fromBed = (pgState.pgBeds || []).find(b => b.id === tenant.bedId) || null;

    return {
      isCrossPg: fromPg.id !== toPg.id,
      tenant,
      fromPg,
      fromRoom,
      fromBed,
      toPg,
      toRoom,
      toBed,
      transferDate,
      transferMonth,
      rentEffectiveDate,
      rentEffectiveMonth,
      nextBillingMonth,
      existingMonthlyRent,
      newMonthlyRent,
      rentDifference: newMonthlyRent - existingMonthlyRent,
      oldSharingType: tenant.sharingType || '—',
      newSharingType: destPlan.sharingType,
      newSharingConfigId: destPlan.sharingConfigId,
      newRentConfigVersion: destPlan.rentConfigVersion,
      newRentConfigReference: destPlan.rentConfigReference,
      oldFoodPreference,
      newFoodPreference: destPlan.foodPreference,
      destAllowedFoods,
      proration,
      currentMonthAlreadyBilled,
      existingCurrentMonthBillId: existingCurrentMonthBill ? existingCurrentMonthBill.id : null,
      existingCurrentMonthBillNumber: existingCurrentMonthBill ? existingCurrentMonthBill.billNumber : null,
      currentMonthProrationCharge,
      currentMonthProrationCredit,
      advanceShortfall,
      advanceSurplus,
      settlementCase,
      existingAdvanceLedgerBalance: ledger.existingAdvanceLedgerBalance,
      advanceUtilized: ledger.advanceUtilized,
      availableAdvanceBalance: ledger.availableAdvanceBalance,
      existingAdvanceBalance: ledger.availableAdvanceBalance,
      totalCollectedAdvance: ledger.totalCollectedAdvance,
      totalRefundedAdvance: ledger.totalRefundedAdvance,
      totalAppliedCredit: ledger.totalAppliedCredit,
      availableCreditBalance: ledger.availableCreditBalance,
      securityDepositHeld: ledger.securityDepositHeld,
      requiredAdvanceBalance,
      additionalAdvanceRequired,
      excessAdvanceAmount
    };
  }

  async function executePgBedTransfer(payload) {
    if (!payload || !payload.pgTenantId || !payload.toPgId || !payload.toRoomId || !payload.toBedId) {
      throw new Error('Tenant, destination PG, destination room, and vacant destination bed are required.');
    }

    const idempotencyKey = payload.idempotencyKey ? String(payload.idempotencyKey).trim() : null;
    if (idempotencyKey && (pgState.pgTransfers || []).some(t => t.idempotencyKey === idempotencyKey)) {
      throw new Error('Duplicate transfer submission prevented. Refresh transfer history to confirm.');
    }

    const preview = previewPgBedTransferSettlement(payload);
    const {
      tenant, fromPg, fromRoom, fromBed, toPg, toRoom, toBed,
      transferDate, transferMonth, rentEffectiveDate, rentEffectiveMonth, nextBillingMonth,
      existingMonthlyRent, newMonthlyRent,
      oldSharingType, newSharingType, newSharingConfigId, newRentConfigVersion, newRentConfigReference,
      oldFoodPreference, newFoodPreference, proration,
      currentMonthAlreadyBilled, existingCurrentMonthBillId, existingCurrentMonthBillNumber,
      currentMonthProrationCharge, currentMonthProrationCredit,
      advanceShortfall, advanceSurplus,
      settlementCase, availableAdvanceBalance, requiredAdvanceBalance,
      additionalAdvanceRequired, excessAdvanceAmount
    } = preview;

    const reason = String(payload.reason || '').trim() || 'Resident bed transfer';
    const paymentDate = String(payload.paymentDate || transferDate).trim();
    const user = getAuthUser();
    const ownerId = payload.ownerId || tenant.ownerId || (user ? user.uid : 'demo-user-1');

    const prorationCreditOffsetIntoAdvance = Math.min(advanceShortfall, currentMonthProrationCredit);
    const advanceChargeOffsetFromSurplus = Math.min(advanceSurplus, currentMonthProrationCharge);
    const netAdvanceSurplusAfterCharge = Math.max(0, advanceSurplus - advanceChargeOffsetFromSurplus);
    const netProrationCreditAfterOffset = Math.max(0, currentMonthProrationCredit - prorationCreditOffsetIntoAdvance);

    let settlementChoice = 'none';
    let additionalAdvanceCollected = 0;
    let collectedAdvanceSlice = 0;
    let collectedProrationSlice = 0;
    let additionalAdvanceRemaining = additionalAdvanceRequired;
    let creditCreatedAmount = 0;
    let creditAdvanceSlice = 0;
    let creditProrationSlice = 0;
    let refundAmount = 0;
    let refundFromAdvance = 0;
    let refundFromProration = 0;
    let paymentMethod = null;
    let transactionReference = null;
    let settlementSummary = '';

    if (settlementCase === 'higher' && additionalAdvanceRequired > 0) {
      const allowDeferred = Boolean(payload.allowDeferredAdvance);
      const rawCollect = payload.additionalAdvanceCollected != null && payload.additionalAdvanceCollected !== ''
        ? Number(payload.additionalAdvanceCollected)
        : (allowDeferred ? 0 : additionalAdvanceRequired);
      if (isNaN(rawCollect) || rawCollect < 0) {
        throw new Error('Collection amount cannot be negative.');
      }
      if (rawCollect > additionalAdvanceRequired) {
        throw new Error(`Collection amount (₹${rawCollect.toLocaleString('en-IN')}) exceeds additional payable (₹${additionalAdvanceRequired.toLocaleString('en-IN')}).`);
      }
      if (rawCollect <= 0 && !allowDeferred) {
        throw new Error(`Please collect ₹${additionalAdvanceRequired.toLocaleString('en-IN')} or explicitly defer before confirming transfer.`);
      }
      if (rawCollect > 0) {
        const val = validatePaymentMethodAndRef(payload.paymentMethod || 'UPI', payload.transactionReference, rawCollect, 'Transfer Settlement Collection');
        paymentMethod = val.paymentMethod;
        transactionReference = val.transactionReference;
      }
      additionalAdvanceCollected = rawCollect;
      additionalAdvanceRemaining = Math.max(0, additionalAdvanceRequired - rawCollect);
      const remainingAdvanceGapAfterCredit = Math.max(0, advanceShortfall - prorationCreditOffsetIntoAdvance);
      collectedAdvanceSlice = Math.min(remainingAdvanceGapAfterCredit, rawCollect);
      const remainingProrationAfterAdv = Math.max(0, currentMonthProrationCharge - advanceChargeOffsetFromSurplus);
      collectedProrationSlice = Math.max(0, Math.min(remainingProrationAfterAdv, rawCollect - collectedAdvanceSlice));
      settlementChoice = rawCollect > 0 ? 'collect_advance' : 'deferred_advance';
      const parts = [];
      if (collectedAdvanceSlice > 0) parts.push(`Advance ₹${collectedAdvanceSlice.toLocaleString('en-IN')}`);
      if (collectedProrationSlice > 0) parts.push(`Pro-rata ${transferMonth} ₹${collectedProrationSlice.toLocaleString('en-IN')}`);
      settlementSummary = rawCollect > 0
        ? `Collected ₹${rawCollect.toLocaleString('en-IN')} (${parts.join(' + ') || 'Settlement'}) via ${paymentMethod}${transactionReference ? ` • ${transactionReference}` : ''}; pending ₹${additionalAdvanceRemaining.toLocaleString('en-IN')}.`
        : `Deferred ₹${additionalAdvanceRequired.toLocaleString('en-IN')} transfer payable (Advance shortfall ₹${advanceShortfall.toLocaleString('en-IN')}, Prorated adj ₹${currentMonthProrationCharge.toLocaleString('en-IN')}).`;
    } else if (settlementCase === 'lower' && excessAdvanceAmount > 0) {
      const rawChoice = String(payload.settlementChoice || '').trim().toLowerCase();
      if (rawChoice !== 'next_bill_credit' && rawChoice !== 'refund') {
        throw new Error('For excess credit balance, please choose either Adjust in Next Month\'s Bill or Refund to Tenant.');
      }
      settlementChoice = rawChoice;
      if (rawChoice === 'next_bill_credit') {
        creditCreatedAmount = excessAdvanceAmount;
        creditAdvanceSlice = Math.min(creditCreatedAmount, netAdvanceSurplusAfterCharge);
        creditProrationSlice = Math.max(0, creditCreatedAmount - creditAdvanceSlice);
        paymentMethod = 'Advance Credit';
        settlementSummary = `Created ₹${creditCreatedAmount.toLocaleString('en-IN')} single-use credit for ${nextBillingMonth} (Advance surplus ₹${netAdvanceSurplusAfterCharge.toLocaleString('en-IN')}${netProrationCreditAfterOffset > 0 ? ` + Pro-rata credit ₹${netProrationCreditAfterOffset.toLocaleString('en-IN')}` : ''}).`;
      } else {
        const rawRefAmt = payload.refundAmount != null && payload.refundAmount !== ''
          ? Number(payload.refundAmount)
          : excessAdvanceAmount;
        if (isNaN(rawRefAmt) || rawRefAmt <= 0 || rawRefAmt > excessAdvanceAmount) {
          throw new Error(`Refund amount must be between ₹1 and ₹${excessAdvanceAmount.toLocaleString('en-IN')}.`);
        }
        const val = validatePaymentMethodAndRef(payload.paymentMethod || 'UPI', payload.transactionReference, rawRefAmt, 'Transfer Excess Refund');
        paymentMethod = val.paymentMethod;
        transactionReference = val.transactionReference;
        refundAmount = rawRefAmt;
        refundFromAdvance = Math.min(refundAmount, netAdvanceSurplusAfterCharge);
        refundFromProration = Math.max(0, refundAmount - refundFromAdvance);
        if (rawRefAmt < excessAdvanceAmount) {
          creditCreatedAmount = excessAdvanceAmount - rawRefAmt;
          creditAdvanceSlice = Math.max(0, netAdvanceSurplusAfterCharge - refundFromAdvance);
          creditProrationSlice = Math.max(0, creditCreatedAmount - creditAdvanceSlice);
        }
        settlementSummary = `Refunded ₹${refundAmount.toLocaleString('en-IN')} via ${paymentMethod}${transactionReference ? ` (${transactionReference})` : ''}${creditCreatedAmount > 0 ? `; remaining ₹${creditCreatedAmount.toLocaleString('en-IN')} credited to ${nextBillingMonth}` : ''}.`;
      }
    } else {
      settlementChoice = 'none';
      settlementSummary = currentMonthAlreadyBilled
        ? `Same-day pro-rata settled with zero net balance due (${transferMonth}: ₹${proration.proratedMonthTotal.toLocaleString('en-IN')}).`
        : `Net balance due ₹0; ${transferMonth} bill will use pro-rated transfer rent (₹${proration.proratedMonthTotal.toLocaleString('en-IN')}).`;
    }

    const now = new Date().toISOString();
    const transferNumber = generateNextPgTransferNumber(pgState.pgTransfers);
    const deterministicTransferId = idempotencyKey
      ? `pgtr_${idempotencyKey.replace(/[^a-zA-Z0-9_-]/g, '_')}`
      : `pgtr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const transferDoc = {
      transferNumber,
      ownerId,
      pgTenantId: tenant.id,
      tenantName: tenant.name,
      tenantMobile: tenant.mobile || tenant.mobileNumber || '',
      tenantAuthUid: tenant.tenantAuthUid || null,
      isCrossPg: fromPg.id !== toPg.id,
      fromPgId: fromPg.id,
      fromPgName: fromPg.name,
      fromRoomId: fromRoom ? fromRoom.id : (tenant.roomId || null),
      fromRoomNumber: tenant.roomNumber || (fromRoom ? fromRoom.roomNumber : '—'),
      fromBedId: tenant.bedId || (fromBed ? fromBed.id : null),
      fromBedNumber: tenant.bedNumber || (fromBed ? fromBed.bedNumber : '—'),
      toPgId: toPg.id,
      toPgName: toPg.name,
      toRoomId: toRoom.id,
      toRoomNumber: toRoom.roomNumber,
      toBedId: toBed.id,
      toBedNumber: toBed.bedNumber,
      transferDate,
      transferMonth,
      rentEffectiveDate,
      rentEffectiveMonth,
      nextBillingMonth,
      reason,
      previousSharingType: oldSharingType,
      newSharingType,
      newSharingConfigId: newSharingConfigId || null,
      newRentConfigVersion: newRentConfigVersion ?? null,
      newRentConfigReference: newRentConfigReference || null,
      oldFoodPreference,
      newFoodPreference,
      previousMonthlyRent: existingMonthlyRent,
      newMonthlyRent,
      proration,
      currentMonthAlreadyBilled,
      existingCurrentMonthBillId,
      existingCurrentMonthBillNumber,
      currentMonthProrationCharge,
      currentMonthProrationCredit,
      settlementCase,
      settlementChoice,
      existingAdvanceBalance: availableAdvanceBalance,
      advanceUtilizedAtTransfer: preview.advanceUtilized,
      availableAdvanceBalance,
      requiredAdvanceBalance,
      additionalAdvanceRequired,
      additionalAdvanceCollected,
      collectedAdvanceSlice,
      collectedProrationSlice,
      additionalAdvanceRemaining,
      excessAdvanceAmount,
      creditCreatedAmount,
      refundAmount,
      paymentMethod,
      transactionReference,
      settlementSummary,
      status: 'completed',
      idempotencyKey,
      createdAt: now
    };

    // Immediate effective-date tenant update (new rate active from transferDate; historical bills stay immutable)
    const advanceRefundDelta = Math.min(Number(tenant.advancePaidAmount || 0), refundFromAdvance);
    const nextAdvancePaid = Math.max(0, Number(tenant.advancePaidAmount || 0) + collectedAdvanceSlice + prorationCreditOffsetIntoAdvance - advanceRefundDelta);
    const nextAdvanceUtilized = Number(tenant.advanceUtilizedAmount || 0) + advanceChargeOffsetFromSurplus;
    const nextNetAdvanceHeld = Math.max(0, nextAdvancePaid - nextAdvanceUtilized);
    const nextAdvanceDue = Math.max(newMonthlyRent, nextNetAdvanceHeld);
    const nextAdvanceRem = Math.max(0, nextAdvanceDue - nextNetAdvanceHeld);
    const nextAdvStatus = nextNetAdvanceHeld >= newMonthlyRent && newMonthlyRent > 0
      ? 'paid'
      : (nextNetAdvanceHeld > 0 ? 'partial' : 'unpaid');

    const tenantPatch = {
      pgId: toPg.id,
      roomId: toRoom.id,
      bedId: toBed.id,
      roomNumber: toRoom.roomNumber,
      bedNumber: toBed.bedNumber,
      floor: toRoom.floor || '',
      sharingType: newSharingType,
      sharingConfigId: newSharingConfigId || null,
      foodPreference: newFoodPreference,
      applicableMonthlyRent: newMonthlyRent,
      monthlyRent: newMonthlyRent,
      rentConfigReference: newRentConfigReference || tenant.rentConfigReference || null,
      rentConfigVersion: newRentConfigVersion ?? tenant.rentConfigVersion ?? null,
      transferDate,
      lastTransferId: deterministicTransferId,
      lastTransferNumber: transferNumber,
      rentEffectiveDate,
      rentEffectiveMonth,
      advancePaidAmount: nextAdvancePaid,
      advanceDueAmount: nextAdvanceDue,
      advanceRemainingAmount: nextAdvanceRem,
      advancePaymentStatus: nextAdvStatus,
      advanceUtilizedAmount: nextAdvanceUtilized,
      advanceRefundedAmount: Number(tenant.advanceRefundedAmount || 0) + advanceRefundDelta,
      updatedAt: now
    };

    const paymentEntries = [];
    const ledgerEntries = [];
    let createdCreditDoc = null;
    let createdAdjustmentDoc = null;

    if (collectedAdvanceSlice > 0) {
      paymentEntries.push({
        ownerId,
        pgId: toPg.id,
        roomId: toRoom.id,
        bedId: toBed.id,
        pgTenantId: tenant.id,
        tenantName: tenant.name,
        tenantAuthUid: tenant.tenantAuthUid || null,
        transferId: deterministicTransferId,
        transferNumber,
        paymentCategory: 'transfer_advance_collection',
        billingPeriod: transferMonth,
        expectedAmount: advanceShortfall,
        amount: collectedAdvanceSlice,
        paymentDate,
        paymentMethod,
        paymentStatusAtTime: collectedAdvanceSlice >= advanceShortfall ? 'paid' : 'partial',
        transactionReference,
        notes: `Additional advance rent for same-day transfer ${transferNumber} (${tenant.roomNumber} -> Rm ${toRoom.roomNumber} ${toBed.bedNumber})`,
        createdAt: now
      });
      ledgerEntries.push({
        ownerId,
        pgId: toPg.id,
        pgTenantId: tenant.id,
        tenantAuthUid: tenant.tenantAuthUid || null,
        transferId: deterministicTransferId,
        transferNumber,
        transactionType: 'transfer_advance_collection',
        amount: collectedAdvanceSlice,
        transactionDate: paymentDate,
        paymentMethod,
        transactionReference,
        status: 'completed',
        effectiveMonth: rentEffectiveMonth,
        notes: settlementSummary,
        createdAt: now
      });
    }

    if (collectedProrationSlice > 0) {
      paymentEntries.push({
        ownerId,
        pgId: toPg.id,
        roomId: toRoom.id,
        bedId: toBed.id,
        pgTenantId: tenant.id,
        tenantName: tenant.name,
        tenantAuthUid: tenant.tenantAuthUid || null,
        transferId: deterministicTransferId,
        transferNumber,
        paymentCategory: 'transfer_prorated_rent_adjustment',
        billingPeriod: transferMonth,
        expectedAmount: currentMonthProrationCharge,
        amount: collectedProrationSlice,
        paymentDate,
        paymentMethod,
        paymentStatusAtTime: collectedProrationSlice >= currentMonthProrationCharge ? 'paid' : 'partial',
        transactionReference,
        notes: `Pro-rata transfer rent adjustment (${proration.newPeriodStart}..${proration.newPeriodEnd}, ${proration.newDays}/${proration.totalDaysInMonth} days)`,
        createdAt: now
      });
      ledgerEntries.push({
        ownerId,
        pgId: toPg.id,
        pgTenantId: tenant.id,
        tenantAuthUid: tenant.tenantAuthUid || null,
        transferId: deterministicTransferId,
        transferNumber,
        transactionType: 'transfer_prorated_rent_adjustment',
        amount: collectedProrationSlice,
        transactionDate: paymentDate,
        paymentMethod,
        transactionReference,
        status: 'settled',
        effectiveMonth: transferMonth,
        notes: `Immediate settlement of ${transferMonth} pro-rata transfer rent adjustment (Ref bill ${existingCurrentMonthBillNumber || transferMonth})`,
        createdAt: now
      });
    }

    // Create immutable transfer adjustment record whenever current month bill already exists and proration delta !== 0
    if (currentMonthAlreadyBilled && (currentMonthProrationCharge > 0 || currentMonthProrationCredit > 0)) {
      const prorationSettledTotal = collectedProrationSlice + advanceChargeOffsetFromSurplus;
      const unsettledCharge = Math.max(0, currentMonthProrationCharge - prorationSettledTotal);
      if (unsettledCharge > 0) {
        createdAdjustmentDoc = {
          id: `pgadj_${deterministicTransferId}`,
          ownerId,
          pgId: toPg.id,
          pgTenantId: tenant.id,
          tenantAuthUid: tenant.tenantAuthUid || null,
          transferId: deterministicTransferId,
          transferNumber,
          billingMonth: transferMonth,
          referenceBillId: existingCurrentMonthBillId,
          referenceBillNumber: existingCurrentMonthBillNumber,
          adjustmentType: 'prorated_upgrade_charge',
          amount: unsettledCharge,
          totalProratedDelta: currentMonthProrationCharge,
          settledAtTransfer: prorationSettledTotal,
          effectiveFromMonth: nextBillingMonth,
          status: 'pending',
          proration,
          notes: `Unsettled ${transferMonth} pro-rata difference (${proration.newPeriodStart}..${proration.newPeriodEnd}) carried to ${nextBillingMonth} without modifying ${existingCurrentMonthBillNumber}.`,
          createdAt: now
        };
      } else {
        createdAdjustmentDoc = {
          id: `pgadj_${deterministicTransferId}`,
          ownerId,
          pgId: toPg.id,
          pgTenantId: tenant.id,
          tenantAuthUid: tenant.tenantAuthUid || null,
          transferId: deterministicTransferId,
          transferNumber,
          billingMonth: transferMonth,
          referenceBillId: existingCurrentMonthBillId,
          referenceBillNumber: existingCurrentMonthBillNumber,
          adjustmentType: currentMonthProrationCharge > 0 ? 'prorated_upgrade_charge' : 'prorated_downgrade_credit',
          amount: currentMonthProrationCharge > 0 ? currentMonthProrationCharge : currentMonthProrationCredit,
          totalProratedDelta: proration.proratedDelta,
          settledAtTransfer: currentMonthProrationCharge > 0 ? prorationSettledTotal : currentMonthProrationCredit,
          effectiveFromMonth: transferMonth,
          status: 'settled',
          proration,
          notes: currentMonthProrationCharge > 0
            ? `Settled ${transferMonth} pro-rata difference immediately at transfer without altering ${existingCurrentMonthBillNumber}.`
            : `Settled ${transferMonth} pro-rata downgrade credit via ${settlementChoice} without altering ${existingCurrentMonthBillNumber}.`,
          createdAt: now
        };
      }
    }

    if (prorationCreditOffsetIntoAdvance > 0) {
      paymentEntries.push({
        ownerId,
        pgId: toPg.id,
        roomId: toRoom.id,
        bedId: toBed.id,
        pgTenantId: tenant.id,
        tenantName: tenant.name,
        tenantAuthUid: tenant.tenantAuthUid || null,
        transferId: deterministicTransferId,
        transferNumber,
        paymentCategory: 'transfer_advance_collection',
        subCategory: 'proration_credit_offset',
        billingPeriod: transferMonth,
        expectedAmount: prorationCreditOffsetIntoAdvance,
        amount: prorationCreditOffsetIntoAdvance,
        paymentDate,
        paymentMethod: 'Pro-Rata Credit Offset',
        paymentStatusAtTime: 'paid',
        transactionReference: existingCurrentMonthBillNumber || transferNumber,
        notes: `${transferMonth} overbilled pro-rata rent credit allocated to Advance for ${transferNumber}`,
        createdAt: now
      });
      ledgerEntries.push({
        ownerId,
        pgId: toPg.id,
        pgTenantId: tenant.id,
        tenantAuthUid: tenant.tenantAuthUid || null,
        transferId: deterministicTransferId,
        transferNumber,
        transactionType: 'transfer_prorated_credit_to_advance',
        amount: prorationCreditOffsetIntoAdvance,
        transactionDate: paymentDate,
        paymentMethod: 'Pro-Rata Credit Offset',
        transactionReference: existingCurrentMonthBillNumber || transferNumber,
        status: 'completed',
        effectiveMonth: transferMonth,
        notes: `Allocated ₹${prorationCreditOffsetIntoAdvance.toLocaleString('en-IN')} ${transferMonth} pro-rata rent credit toward required advance`,
        createdAt: now
      });
    }

    if (advanceChargeOffsetFromSurplus > 0) {
      ledgerEntries.push({
        ownerId,
        pgId: toPg.id,
        pgTenantId: tenant.id,
        tenantAuthUid: tenant.tenantAuthUid || null,
        transferId: deterministicTransferId,
        transferNumber,
        transactionType: 'transfer_advance_to_proration',
        amount: advanceChargeOffsetFromSurplus,
        transactionDate: paymentDate,
        paymentMethod: 'Advance Offset',
        transactionReference: existingCurrentMonthBillNumber || transferNumber,
        status: 'settled',
        effectiveMonth: transferMonth,
        notes: `Applied ₹${advanceChargeOffsetFromSurplus.toLocaleString('en-IN')} excess advance directly against ${transferMonth} pro-rata upgrade charge`,
        createdAt: now
      });
    }

    if (creditCreatedAmount > 0) {
      createdCreditDoc = {
        id: `pgcred_${deterministicTransferId}`,
        ownerId,
        pgId: toPg.id,
        pgTenantId: tenant.id,
        tenantAuthUid: tenant.tenantAuthUid || null,
        transferId: deterministicTransferId,
        transferNumber,
        amount: creditCreatedAmount,
        advanceCreditSlice: creditAdvanceSlice,
        prorationCreditSlice: creditProrationSlice,
        effectiveFromMonth: nextBillingMonth,
        status: 'available',
        appliedBillId: null,
        appliedBillNumber: null,
        appliedBillingMonth: null,
        appliedAt: null,
        notes: `Excess credit from transfer ${transferNumber} (${transferDate}) for ${nextBillingMonth} bill`,
        createdAt: now
      };
      ledgerEntries.push({
        ownerId,
        pgId: toPg.id,
        pgTenantId: tenant.id,
        tenantAuthUid: tenant.tenantAuthUid || null,
        transferId: deterministicTransferId,
        transferNumber,
        creditId: createdCreditDoc.id,
        transactionType: 'transfer_advance_credit',
        amount: creditCreatedAmount,
        advanceCreditSlice: creditAdvanceSlice,
        prorationCreditSlice: creditProrationSlice,
        transactionDate: transferDate,
        paymentMethod: 'Advance Credit',
        transactionReference: transferNumber,
        status: 'available',
        effectiveMonth: nextBillingMonth,
        notes: settlementSummary,
        createdAt: now
      });
    }

    if (refundFromAdvance > 0) {
      paymentEntries.push({
        ownerId,
        pgId: toPg.id,
        roomId: toRoom.id,
        bedId: toBed.id,
        pgTenantId: tenant.id,
        tenantName: tenant.name,
        tenantAuthUid: tenant.tenantAuthUid || null,
        transferId: deterministicTransferId,
        transferNumber,
        paymentCategory: 'transfer_advance_refund',
        billingPeriod: transferMonth,
        expectedAmount: netAdvanceSurplusAfterCharge,
        amount: refundFromAdvance,
        paymentDate,
        paymentMethod,
        paymentStatusAtTime: 'refunded',
        transactionReference,
        notes: `Transfer excess advance refund for ${transferNumber} (${transferDate})`,
        createdAt: now
      });
      ledgerEntries.push({
        ownerId,
        pgId: toPg.id,
        pgTenantId: tenant.id,
        tenantAuthUid: tenant.tenantAuthUid || null,
        transferId: deterministicTransferId,
        transferNumber,
        transactionType: 'transfer_advance_refund',
        amount: refundFromAdvance,
        transactionDate: paymentDate,
        paymentMethod,
        transactionReference,
        status: 'refunded',
        effectiveMonth: transferMonth,
        notes: settlementSummary,
        createdAt: now
      });
    }

    if (refundFromProration > 0) {
      paymentEntries.push({
        ownerId,
        pgId: toPg.id,
        roomId: toRoom.id,
        bedId: toBed.id,
        pgTenantId: tenant.id,
        tenantName: tenant.name,
        tenantAuthUid: tenant.tenantAuthUid || null,
        transferId: deterministicTransferId,
        transferNumber,
        paymentCategory: 'transfer_prorated_rent_refund',
        billingPeriod: transferMonth,
        expectedAmount: netProrationCreditAfterOffset,
        amount: refundFromProration,
        paymentDate,
        paymentMethod,
        paymentStatusAtTime: 'refunded',
        transactionReference,
        notes: `Pro-rata ${transferMonth} rent overcharge refund for ${transferNumber} (${transferDate})`,
        createdAt: now
      });
      ledgerEntries.push({
        ownerId,
        pgId: toPg.id,
        pgTenantId: tenant.id,
        tenantAuthUid: tenant.tenantAuthUid || null,
        transferId: deterministicTransferId,
        transferNumber,
        transactionType: 'transfer_prorated_rent_refund',
        amount: refundFromProration,
        transactionDate: paymentDate,
        paymentMethod,
        transactionReference,
        status: 'refunded',
        effectiveMonth: transferMonth,
        notes: `Refunded ₹${refundFromProration.toLocaleString('en-IN')} ${transferMonth} overbilled rent share without reducing Advance`,
        createdAt: now
      });
    }

    const fbDb = getDb();
    if (user && !isDemo() && fbDb) {
      const transferRef = fbDb.collection('pg_transfers').doc(deterministicTransferId);
      const tenantRef = fbDb.collection('pg_tenants').doc(tenant.id);
      const fromPgRef = fbDb.collection('pg_properties').doc(fromPg.id);
      const toPgRef = fbDb.collection('pg_properties').doc(toPg.id);
      const fromBedRef = tenant.bedId ? fbDb.collection('pg_beds').doc(tenant.bedId) : null;
      const toBedRef = fbDb.collection('pg_beds').doc(toBed.id);

      await fbDb.runTransaction(async (tx) => {
        const [trSnap, tSnap, fPgSnap, tPgSnap, tBedSnap] = await Promise.all([
          tx.get(transferRef),
          tx.get(tenantRef),
          tx.get(fromPgRef),
          tx.get(toPgRef),
          tx.get(toBedRef)
        ]);
        const fBedSnap = fromBedRef ? await tx.get(fromBedRef) : null;

        if (trSnap.exists) {
          throw new Error('Duplicate transfer submission prevented.');
        }
        if (!fPgSnap.exists || fPgSnap.data().ownerId !== ownerId || !tPgSnap.exists || tPgSnap.data().ownerId !== ownerId) {
          throw new Error('Unauthorized: Source and destination PGs must belong to your account.');
        }
        if (!tSnap.exists || tSnap.data().ownerId !== ownerId || (tSnap.data().status && tSnap.data().status !== 'active')) {
          throw new Error('Tenant record is inactive or invalid.');
        }
        if (tenant.bedId && tSnap.data().bedId !== tenant.bedId) {
          throw new Error('Concurrent transfer conflict: Tenant bed allocation has already changed.');
        }
        if (!tBedSnap.exists || tBedSnap.data().status !== 'vacant' || tBedSnap.data().currentTenantId) {
          throw new Error(`Destination bed ${toBed.bedNumber} is no longer vacant (concurrent allocation conflict).`);
        }

        if (fromBedRef && fBedSnap && fBedSnap.exists) {
          tx.update(fromBedRef, {
            status: 'vacant',
            currentTenantId: null,
            currentTenantName: null,
            updatedAt: now
          });
        }
        tx.update(toBedRef, {
          status: 'occupied',
          currentTenantId: tenant.id,
          currentTenantName: tenant.name,
          monthlyRent: newMonthlyRent,
          updatedAt: now
        });
        tx.update(tenantRef, tenantPatch);

        if (tenant.tenantAuthUid) {
          tx.set(fbDb.collection('users').doc(tenant.tenantAuthUid), {
            pgId: toPg.id,
            roomId: toRoom.id,
            bedId: toBed.id,
            updatedAt: now
          }, { merge: true });
        }

        tx.set(transferRef, transferDoc);

        paymentEntries.forEach(pe => {
          const pRef = fbDb.collection('pg_payments').doc();
          tx.set(pRef, pe);
          pe._id = pRef.id;
        });

        if (createdCreditDoc) {
          const { id: credId, ...credPayload } = createdCreditDoc;
          tx.set(fbDb.collection('pg_advance_credits').doc(credId), credPayload);
        }

        if (createdAdjustmentDoc) {
          const { id: adjId, ...adjPayload } = createdAdjustmentDoc;
          tx.set(fbDb.collection('pg_transfer_adjustments').doc(adjId), adjPayload);
        }

        ledgerEntries.forEach(le => {
          const lRef = fbDb.collection('pg_financial_ledger').doc();
          tx.set(lRef, le);
          le._id = lRef.id;
        });
      });
    } else {
      const liveTenant = pgState.pgTenants.find(t => t.id === tenant.id);
      const liveToBed = pgState.pgBeds.find(b => b.id === toBed.id);
      const liveFromBed = tenant.bedId ? pgState.pgBeds.find(b => b.id === tenant.bedId) : null;
      if (!liveTenant || (tenant.bedId && liveTenant.bedId !== tenant.bedId)) {
        throw new Error('Concurrent transfer conflict: Tenant bed allocation has already changed.');
      }
      if (!liveToBed || liveToBed.status !== 'vacant' || liveToBed.currentTenantId) {
        throw new Error(`Destination bed ${toBed.bedNumber} is no longer vacant (concurrent allocation conflict).`);
      }

      if (liveFromBed) {
        liveFromBed.status = 'vacant';
        liveFromBed.currentTenantId = null;
        liveFromBed.currentTenantName = null;
        liveFromBed.updatedAt = now;
      }
      liveToBed.status = 'occupied';
      liveToBed.currentTenantId = tenant.id;
      liveToBed.currentTenantName = tenant.name;
      liveToBed.monthlyRent = newMonthlyRent;
      liveToBed.updatedAt = now;
    }

    const tIdx = pgState.pgTenants.findIndex(t => t.id === tenant.id);
    if (tIdx !== -1) {
      pgState.pgTenants[tIdx] = { ...pgState.pgTenants[tIdx], ...tenantPatch };
    }
    if (fromBed) {
      const fbIdx = pgState.pgBeds.findIndex(b => b.id === fromBed.id);
      if (fbIdx !== -1) {
        pgState.pgBeds[fbIdx] = { ...pgState.pgBeds[fbIdx], status: 'vacant', currentTenantId: null, currentTenantName: null, updatedAt: now };
      }
    }
    const tbIdx = pgState.pgBeds.findIndex(b => b.id === toBed.id);
    if (tbIdx !== -1) {
      pgState.pgBeds[tbIdx] = { ...pgState.pgBeds[tbIdx], status: 'occupied', currentTenantId: tenant.id, currentTenantName: tenant.name, monthlyRent: newMonthlyRent, updatedAt: now };
    }

    const createdTransfer = { id: deterministicTransferId, ...transferDoc };
    if (!pgState.pgTransfers.some(t => t.id === createdTransfer.id)) {
      pgState.pgTransfers.push(createdTransfer);
    }

    const createdPayments = paymentEntries.map(pe => {
      const id = pe._id || `pgpay_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const clean = { ...pe, id };
      delete clean._id;
      if (!pgState.pgPayments.some(x => x.id === clean.id)) pgState.pgPayments.push(clean);
      return clean;
    });

    if (createdCreditDoc && !pgState.pgAdvanceCredits.some(c => c.id === createdCreditDoc.id)) {
      pgState.pgAdvanceCredits.push(createdCreditDoc);
    }
    if (createdAdjustmentDoc && !pgState.pgTransferAdjustments.some(a => a.id === createdAdjustmentDoc.id)) {
      pgState.pgTransferAdjustments.push(createdAdjustmentDoc);
    }

    const createdLedger = ledgerEntries.map(le => {
      const id = le._id || `pgled_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const clean = { ...le, id };
      delete clean._id;
      if (!pgState.pgFinancialLedger.some(x => x.id === clean.id)) pgState.pgFinancialLedger.push(clean);
      return clean;
    });

    notifyRender();
    return {
      transfer: createdTransfer,
      tenant: pgState.pgTenants[tIdx] || tenant,
      payments: createdPayments,
      credit: createdCreditDoc,
      adjustment: createdAdjustmentDoc,
      ledgerEntries: createdLedger
    };
  }

  function getPgTenantTransferHistory(pgTenantId) {
    return (pgState.pgTransfers || [])
      .filter(t => t.pgTenantId === pgTenantId)
      .slice()
      .sort((a, b) => String(b.transferDate || b.createdAt || '').localeCompare(String(a.transferDate || a.createdAt || '')));
  }

  function getOwnerPgTransferHistory(pgIdFilter) {
    return (pgState.pgTransfers || [])
      .filter(t => !pgIdFilter || pgIdFilter === 'all' || t.fromPgId === pgIdFilter || t.toPgId === pgIdFilter)
      .slice()
      .sort((a, b) => String(b.createdAt || b.transferDate || '').localeCompare(String(a.createdAt || a.transferDate || '')));
  }

  function getPgTenantFinancialLedger(pgTenantId) {
    return (pgState.pgFinancialLedger || [])
      .filter(e => e.pgTenantId === pgTenantId)
      .slice()
      .sort((a, b) => String(b.createdAt || b.transactionDate || '').localeCompare(String(a.createdAt || a.transactionDate || '')));
  }

  function formatElectricityPlanSummary(tenant, pg, legacyTenant, legacyProperty) {
    const t = tenant || {};
    const lt = legacyTenant || {};
    const p = pg || {};
    const lp = legacyProperty || {};
    if (t.electricityPlan && String(t.electricityPlan).trim()) {
      return String(t.electricityPlan).trim();
    }
    const billType = String(
      t.electricityBillType || lt.electricityBillType || p.electricityBillType || lp.electricityBillType || 'included'
    ).toLowerCase();
    const rate = t.electricityRatePerUnit ?? lt.electricityRatePerUnit ?? p.electricityRatePerUnit ?? lp.electricityRatePerUnit;
    const fixed = t.electricityFixedAmount ?? lt.electricityFixedAmount ?? p.electricityFixedAmount ?? lp.electricityFixedAmount;
    const meter = t.initialMeterReading ?? lt.initialMeterReading;

    if (billType === 'fixed' && Number(fixed) > 0) {
      return `Fixed ₹${Number(fixed).toLocaleString('en-IN')}/mo`;
    }
    if (billType === 'metered' || billType === 'per_unit' || billType === 'unit' || (Number(rate) > 0)) {
      const ratePart = Number(rate) > 0 ? `₹${Number(rate)}/unit` : 'Per Meter Reading';
      return meter !== undefined && meter !== null && meter !== ''
        ? `Metered (${ratePart}, Initial Reading: ${meter})`
        : `Metered (${ratePart})`;
    }
    if (billType === 'shared') return 'Shared / Split Meter';
    return 'Included in Monthly Rent';
  }

  function findLinkedRecordsForPgTenant(tenant) {
    if (!tenant) return { linkedUser: null, linkedLegacyTenant: null, linkedProperty: null, linkedUnit: null };
    const uid = tenant.tenantAuthUid || null;
    const cleanMob = normalizeKey(tenant.mobileNumber || tenant.mobile || tenant.authLoginId);

    const linkedUser = (pgState.linkedUsers || []).find(u =>
      (uid && (u.uid === uid || u.id === uid)) ||
      (tenant.ownerId && u.ownerId === tenant.ownerId && cleanMob && normalizeKey(u.phone || u.mobileNumber) === cleanMob)
    ) || null;

    const linkedLegacyTenant = (pgState.legacyTenants || []).find(lt =>
      (tenant.linkedTenantId && lt.id === tenant.linkedTenantId) ||
      (linkedUser && linkedUser.tenantId && lt.id === linkedUser.tenantId) ||
      (uid && lt.tenantAuthUid === uid) ||
      (tenant.ownerId && lt.ownerId === tenant.ownerId && cleanMob && normalizeKey(lt.mobileNumber || lt.mobile) === cleanMob)
    ) || null;

    const linkedProperty = linkedLegacyTenant
      ? (pgState.legacyProperties || []).find(pr => pr.id === linkedLegacyTenant.propertyId) || null
      : null;
    const linkedUnit = linkedLegacyTenant
      ? (pgState.legacyUnits || []).find(un => un.id === linkedLegacyTenant.unitId) || null
      : null;

    return { linkedUser, linkedLegacyTenant, linkedProperty, linkedUnit };
  }

  function getHydratedPgTenantProfile(pgTenantId, callerOptions = {}) {
    const tenant = (pgState.pgTenants || []).find(t => t.id === pgTenantId);
    if (!tenant) return null;

    const currentUser = getAuthUser();
    const callerOwnerId = callerOptions.ownerId || (currentUser ? currentUser.uid : null);
    if (!isDemo() && callerOwnerId && tenant.ownerId && tenant.ownerId !== callerOwnerId) {
      throw new Error('Unauthorized: Cross-owner tenant profile access denied.');
    }

    const pg = (pgState.pgProperties || []).find(p => p.id === tenant.pgId) || null;
    const room = (pgState.pgRooms || []).find(r => r.id === tenant.roomId) || null;
    const bed = (pgState.pgBeds || []).find(b => b.id === tenant.bedId) || null;
    const { linkedUser, linkedLegacyTenant, linkedProperty, linkedUnit } = findLinkedRecordsForPgTenant(tenant);

    const pickNonEmpty = (...vals) => {
      for (const v of vals) {
        if (v !== undefined && v !== null && String(v).trim() !== '') return v;
      }
      return '';
    };

    const isOwnerAuthorized = Boolean(
      isDemo() || !callerOwnerId || !tenant.ownerId || tenant.ownerId === callerOwnerId
    );

    const liveIsFirstLogin = (linkedUser && typeof linkedUser.isFirstLogin === 'boolean')
      ? linkedUser.isFirstLogin
      : Boolean(tenant.isFirstLogin);

    const hasAccount = Boolean(tenant.tenantAuthUid || tenant.authLoginId || (linkedUser && (linkedUser.uid || linkedUser.id)));
    const accountLifecycleStatus = !hasAccount
      ? 'not_created'
      : (liveIsFirstLogin ? 'first_login_pending' : 'active');

    // Merge PG bills + any unique legacy bills tied to the linked Landlord tenant
    const pgBills = typeof getPgTenantBills === 'function' ? getPgTenantBills(tenant.id) : [];
    const seenBillIds = new Set(pgBills.map(b => b.id));
    const ltId = linkedLegacyTenant ? linkedLegacyTenant.id : null;
    const extraLegacyBills = (ltId ? (pgState.legacyBills || []).filter(b => b.tenantId === ltId && !seenBillIds.has(b.id)) : [])
      .map(b => {
        const due = Math.max(0, Number(b.totalAmount ?? b.amount ?? 0));
        const paid = Math.max(0, Number(b.paidAmount ?? 0));
        const rem = Math.max(0, due - paid);
        return {
          ...b,
          billNumber: b.billNumber || b.id,
          billingMonth: b.billingMonth || b.month || '—',
          currentRent: Number(b.rentAmount ?? b.amount ?? due),
          previousDue: Number(b.previousDue ?? 0),
          totalPayable: due,
          totalPaid: paid,
          currentBillRemaining: rem,
          paymentStatus: rem <= 0 ? 'paid' : (paid > 0 ? 'partial' : 'unpaid'),
          isLegacyPropertyBill: true
        };
      });
    const allBills = [...pgBills, ...extraLegacyBills].sort((a, b) =>
      String(b.billingMonth || b.createdAt || '').localeCompare(String(a.billingMonth || a.createdAt || ''))
    );

    // Merge PG payments + unique legacy payments
    const pgPays = typeof getPgTenantPayments === 'function' ? getPgTenantPayments(tenant.id) : [];
    const seenPayIds = new Set(pgPays.map(p => p.id));
    const extraLegacyPays = (ltId ? (pgState.legacyPayments || []).filter(p => p.tenantId === ltId && !seenPayIds.has(p.id)) : [])
      .map(p => ({ ...p, isLegacyPropertyPayment: true }));
    const allPayments = [...pgPays, ...extraLegacyPays].sort((a, b) =>
      String(b.paymentDate || b.createdAt || '').localeCompare(String(a.paymentDate || a.createdAt || ''))
    );

    const outstandingDues = allBills.reduce((s, b) => s + Math.max(0, Number(b.currentBillRemaining ?? 0)), 0);
    const totalBilled = allBills.reduce((s, b) => s + Math.max(0, Number(b.currentRent ?? b.totalPayable ?? 0)), 0);
    const totalBillsPaid = allBills.reduce((s, b) => s + Math.max(0, Number(b.totalPaid ?? b.paidAmount ?? 0)), 0);

    const idProofType = pickNonEmpty(tenant.idProofType, linkedLegacyTenant && linkedLegacyTenant.idProofType) || 'None';
    const rawDocNum = pickNonEmpty(tenant.documentNumber, linkedLegacyTenant && linkedLegacyTenant.documentNumber);

    const merged = {
      ...tenant,
      name: pickNonEmpty(tenant.name, linkedLegacyTenant && linkedLegacyTenant.name, linkedUser && linkedUser.name) || '—',
      mobileNumber: pickNonEmpty(tenant.mobileNumber, tenant.mobile, linkedLegacyTenant && (linkedLegacyTenant.mobileNumber || linkedLegacyTenant.mobile), linkedUser && (linkedUser.phone || linkedUser.mobileNumber)),
      email: pickNonEmpty(tenant.email, linkedUser && linkedUser.contactEmail, linkedLegacyTenant && linkedLegacyTenant.email),
      gender: pickNonEmpty(tenant.gender, linkedLegacyTenant && linkedLegacyTenant.gender),
      occupation: pickNonEmpty(tenant.occupation, linkedLegacyTenant && linkedLegacyTenant.occupation),
      totalMembers: Number(tenant.totalMembers ?? (linkedLegacyTenant && linkedLegacyTenant.totalMembers) ?? 1) || 1,
      emergencyContact: pickNonEmpty(tenant.emergencyContact, linkedLegacyTenant && linkedLegacyTenant.emergencyContact),
      currentAddress: pickNonEmpty(tenant.currentAddress, linkedLegacyTenant && linkedLegacyTenant.currentAddress, linkedLegacyTenant && linkedLegacyTenant.address),
      idProofType,
      documentNumber: isOwnerAuthorized ? (rawDocNum || '—') : 'Restricted',
      pgName: pickNonEmpty(tenant.pgName, pg && pg.name, linkedProperty && linkedProperty.name) || '—',
      roomNumber: pickNonEmpty(tenant.roomNumber, room && room.roomNumber, linkedUnit && linkedUnit.unitNumber) || '—',
      floor: pickNonEmpty(tenant.floor, room && room.floor) || '1st Floor',
      bedNumber: pickNonEmpty(tenant.bedNumber, bed && bed.bedNumber) || '—',
      sharingType: pickNonEmpty(tenant.sharingType, room && room.sharingType) || 'Single',
      foodPreference: pickNonEmpty(tenant.foodPreference) || 'With Food',
      applicableMonthlyRent: Number(tenant.applicableMonthlyRent ?? tenant.monthlyRent ?? (linkedLegacyTenant && linkedLegacyTenant.monthlyRent) ?? (bed && bed.monthlyRent) ?? 0),
      electricityPlan: formatElectricityPlanSummary(tenant, pg, linkedLegacyTenant, linkedProperty),
      advanceDueAmount: Number(tenant.advanceDueAmount ?? (linkedLegacyTenant && linkedLegacyTenant.advanceAmount) ?? tenant.applicableMonthlyRent ?? 0),
      advancePaidAmount: Number(tenant.advancePaidAmount ?? 0),
      advanceRemainingAmount: Number(tenant.advanceRemainingAmount ?? 0),
      securityDepositAmount: Number(tenant.securityDepositAmount ?? (linkedLegacyTenant && linkedLegacyTenant.securityDeposit) ?? 0),
      securityDepositPaidAmount: Number(tenant.securityDepositPaidAmount ?? 0),
      securityDepositRemainingAmount: Number(tenant.securityDepositRemainingAmount ?? 0),
      moveInDate: pickNonEmpty(tenant.moveInDate, tenant.allocationDate, linkedLegacyTenant && linkedLegacyTenant.moveInDate),
      tenantAuthUid: tenant.tenantAuthUid || (linkedUser && (linkedUser.uid || linkedUser.id)) || null,
      authLoginId: pickNonEmpty(tenant.authLoginId, tenant.mobileNumber, tenant.mobile, linkedUser && (linkedUser.phone || linkedUser.mobileNumber)),
      authEmail: pickNonEmpty(tenant.authEmail, linkedUser && linkedUser.email),
      isFirstLogin: liveIsFirstLogin,
      accountLifecycleStatus,
      hasTempCredentialVault: Boolean(
        tenant.hasTempCredentialVault || pgState._demoTempCredVault[tenant.id]
      ),
      linkedUser,
      linkedLegacyTenant,
      pg,
      room,
      bed,
      bills: allBills,
      payments: allPayments,
      outstandingDues,
      totalBilled,
      totalBillsPaid
    };

    return merged;
  }

  async function syncMissingPgTenantFields(pgTenantId) {
    const idx = pgState.pgTenants.findIndex(t => t.id === pgTenantId);
    if (idx === -1) throw new Error('PG Tenant not found.');
    const existing = pgState.pgTenants[idx];
    const hydrated = getHydratedPgTenantProfile(pgTenantId);
    if (!hydrated) return existing;

    const candidateKeys = [
      'email', 'gender', 'occupation', 'emergencyContact', 'currentAddress',
      'idProofType', 'documentNumber', 'floor', 'electricityPlan'
    ];
    const patch = {};
    candidateKeys.forEach(k => {
      const cur = existing[k];
      const val = hydrated[k];
      if ((cur === undefined || cur === null || String(cur).trim() === '' || cur === '—') &&
          val !== undefined && val !== null && String(val).trim() !== '' && val !== '—' && val !== 'Restricted') {
        patch[k] = val;
      }
    });
    if (hydrated.linkedLegacyTenant && !existing.linkedTenantId) {
      patch.linkedTenantId = hydrated.linkedLegacyTenant.id;
    }
    if (hydrated.tenantAuthUid && !existing.tenantAuthUid) {
      patch.tenantAuthUid = hydrated.tenantAuthUid;
    }
    if (typeof hydrated.isFirstLogin === 'boolean' && hydrated.isFirstLogin !== existing.isFirstLogin) {
      patch.isFirstLogin = hydrated.isFirstLogin;
    }

    if (Object.keys(patch).length === 0) return existing;
    patch.updatedAt = new Date().toISOString();

    const user = getAuthUser();
    const fbDb = getDb();
    if (user && !isDemo() && fbDb) {
      await fbDb.collection('pg_tenants').doc(pgTenantId).update(patch);
    }
    pgState.pgTenants[idx] = { ...existing, ...patch };
    notifyRender();
    return pgState.pgTenants[idx];
  }

  function getFirebaseProjectId() {
    if (typeof window !== 'undefined' && window.fbApp && window.fbApp.options && window.fbApp.options.projectId) {
      return window.fbApp.options.projectId;
    }
    return 'rentora-31c64';
  }

  function getFunctionsInstance() {
    if (typeof window === 'undefined') return null;
    if (window.fbFunctions && typeof window.fbFunctions.httpsCallable === 'function') {
      return window.fbFunctions;
    }
    if (window.fbApp && typeof window.fbApp.functions === 'function') {
      window.fbFunctions = window.fbApp.functions('us-central1');
      return window.fbFunctions;
    }
    return null;
  }

  async function callPgCloudFunction(functionName, data = {}) {
    if (typeof window !== 'undefined' && typeof window.__rentoraPgFunctionsOverride === 'function') {
      return window.__rentoraPgFunctionsOverride(functionName, data);
    }
    const currentUser = (typeof window !== 'undefined' && window.fbAuth && window.fbAuth.currentUser) || getAuthUser();
    if (!currentUser || typeof currentUser.getIdToken !== 'function') {
      const err = new Error('Please sign in again to perform this secure operation.');
      err.code = 'UNAUTHENTICATED';
      throw err;
    }

    const projectId = getFirebaseProjectId();
    const fbFn = getFunctionsInstance();
    if (fbFn) {
      try {
        const callable = fbFn.httpsCallable(functionName);
        const result = await callable(data);
        return result && result.data !== undefined ? result.data : result;
      } catch (sdkErr) {
        const code = String((sdkErr && sdkErr.code) || '');
        const msg = String((sdkErr && sdkErr.message) || '');
        if (code === 'functions/not-found' || code === 'functions/unimplemented' || code === 'functions/unavailable' ||
            (code === 'functions/internal' && (!msg || msg === 'internal'))) {
          const err = new Error(`Cloud Function "${functionName}" is unreachable or not deployed on Firebase project ${projectId} (region us-central1). Deploy Firebase Functions (requires Blaze plan) to use this feature.`);
          err.code = 'FUNCTIONS_UNAVAILABLE';
          throw err;
        }
        if (code === 'functions/permission-denied') {
          const err = new Error(msg || 'Unauthorized owner access.');
          err.code = 'PERMISSION_DENIED';
          throw err;
        }
        if (code === 'functions/unauthenticated') {
          const err = new Error('Please sign in again to perform this secure operation.');
          err.code = 'UNAUTHENTICATED';
          throw err;
        }
        if (code && code.startsWith('functions/') && msg && msg !== 'internal') {
          const err = new Error(msg);
          err.code = code.replace('functions/', '').toUpperCase().replace(/-/g, '_');
          throw err;
        }
        const err = new Error(msg || `Cloud Function "${functionName}" is unreachable on Firebase project ${projectId}.`);
        err.code = 'FUNCTIONS_UNAVAILABLE';
        throw err;
      }
    }

    // Fallback to direct Firebase v1 Callable HTTP endpoint if functions-compat SDK is absent
    const idToken = await currentUser.getIdToken();
    const url = `https://us-central1-${projectId}.cloudfunctions.net/${functionName}`;

    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({ data })
      });
    } catch (netErr) {
      const err = new Error(`Cloud Function "${functionName}" is unreachable on Firebase project ${projectId} (region us-central1). Confirm Firebase Functions are deployed.`);
      err.code = 'FUNCTIONS_UNAVAILABLE';
      throw err;
    }

    if (res.status === 404 || res.status === 405) {
      const err = new Error(`Cloud Function "${functionName}" is not deployed yet on Firebase project ${projectId}.`);
      err.code = 'FUNCTIONS_UNAVAILABLE';
      throw err;
    }

    let body = {};
    try { body = await res.json(); } catch (_) {}
    if (!res.ok || body.error) {
      const errObj = body.error || {};
      const err = new Error(errObj.message || `Cloud Function "${functionName}" failed (${res.status}).`);
      err.code = errObj.status || 'FUNCTION_ERROR';
      throw err;
    }
    return body.result !== undefined ? body.result : body;
  }

  async function revealPgTenantTempPassword(pgTenantId, callerOptions = {}) {
    const profile = getHydratedPgTenantProfile(pgTenantId, callerOptions);
    if (!profile) throw new Error('PG Tenant not found.');
    if (!profile.tenantAuthUid) {
      throw new Error('Tenant App login account has not been created yet.');
    }

    // Strict Security: Reused existing accounts never expose their old password
    if (profile.accountStatus === 'reused_linked' && !profile.hasTempCredentialVault) {
      return {
        available: false,
        reason: 'REUSED_ACCOUNT_NO_TEMP_CREDENTIAL',
        isFirstLogin: Boolean(profile.isFirstLogin),
        temporaryPassword: null,
        message: 'Existing reused account password cannot be retrieved. Use Reset Password to generate a new temporary password.'
      };
    }

    // Strict Security: Once first login is completed, never reveal any password
    if (!profile.isFirstLogin) {
      delete pgState._demoTempCredVault[pgTenantId];
      return {
        available: false,
        reason: 'FIRST_LOGIN_COMPLETED',
        isFirstLogin: false,
        temporaryPassword: null,
        message: 'Tenant has already set their personal password. Passwords are permanently masked for security.'
      };
    }

    const user = getAuthUser();
    const fbDb = getDb();
    if (user && !isDemo() && fbDb) {
      const result = await callPgCloudFunction('getPgTempCredential', { pgTenantId });
      if (result && (result.reason === 'FIRST_LOGIN_COMPLETED' || result.reason === 'already_activated')) {
        const tIdx = pgState.pgTenants.findIndex(t => t.id === pgTenantId);
        if (tIdx !== -1) {
          pgState.pgTenants[tIdx].isFirstLogin = false;
          pgState.pgTenants[tIdx].hasTempCredentialVault = false;
        }
      }
      return result;
    }

    // Demo / Offline verification path
    const demoPass = pgState._demoTempCredVault[pgTenantId] || null;
    if (!demoPass) {
      return {
        available: false,
        reason: 'NO_TEMP_CREDENTIAL',
        isFirstLogin: true,
        temporaryPassword: null,
        message: 'Temporary password is unavailable. Use Reset Password to generate a new temporary password.'
      };
    }
    return {
      available: true,
      isFirstLogin: true,
      temporaryPassword: demoPass,
      authLoginId: profile.authLoginId || profile.mobileNumber
    };
  }

  async function resetPgTenantPassword(pgTenantId, callerOptions = {}) {
    const idx = pgState.pgTenants.findIndex(t => t.id === pgTenantId);
    if (idx === -1) throw new Error('PG Tenant not found.');
    const tenant = pgState.pgTenants[idx];

    const currentUser = getAuthUser();
    const callerOwnerId = callerOptions.ownerId || (currentUser ? currentUser.uid : null);
    if (!isDemo() && callerOwnerId && tenant.ownerId && tenant.ownerId !== callerOwnerId) {
      throw new Error('Unauthorized: Cannot reset password for another owner\'s tenant.');
    }
    if (!tenant.tenantAuthUid) {
      throw new Error('Cannot reset password because no Tenant App account is linked to this tenant.');
    }

    const now = new Date().toISOString();
    const fbDb = getDb();
    if (currentUser && !isDemo() && fbDb) {
      const result = await callPgCloudFunction('resetPgTenantPassword', { pgTenantId });
      // Ensure local cache reflects First Login Pending immediately (zero password stored on pg_tenants!)
      pgState.pgTenants[idx] = {
        ...pgState.pgTenants[idx],
        isFirstLogin: true,
        hasTempCredentialVault: true,
        passwordResetAt: result.passwordResetAt || now,
        updatedAt: now
      };
      const uIdx = (pgState.linkedUsers || []).findIndex(u => u.uid === tenant.tenantAuthUid || u.id === tenant.tenantAuthUid);
      if (uIdx !== -1) {
        pgState.linkedUsers[uIdx] = { ...pgState.linkedUsers[uIdx], isFirstLogin: true, updatedAt: now };
      }
      notifyRender();
      return result;
    }

    // Demo Mode: rotate temporary password into isolated vault (never store plaintext on pg_tenants/users)
    const nextTempPassword = generateSecureTempPassword(8);
    pgState._demoTempCredVault[pgTenantId] = nextTempPassword;
    pgState.pgTenants[idx] = {
      ...tenant,
      isFirstLogin: true,
      hasTempCredentialVault: true,
      passwordResetAt: now,
      updatedAt: now
    };
    const uIdx = (pgState.linkedUsers || []).findIndex(u => u.uid === tenant.tenantAuthUid || u.id === tenant.tenantAuthUid);
    if (uIdx !== -1) {
      pgState.linkedUsers[uIdx] = { ...pgState.linkedUsers[uIdx], isFirstLogin: true, updatedAt: now };
    }
    notifyRender();
    return {
      success: true,
      pgTenantId,
      tenantAuthUid: tenant.tenantAuthUid,
      authLoginId: tenant.authLoginId || tenant.mobileNumber,
      isFirstLogin: true,
      temporaryPassword: nextTempPassword,
      passwordResetAt: now
    };
  }

  // Simulates tenant completing first-login personal password setup in Demo/Tests
  function completePgTenantFirstLoginDemo(pgTenantId) {
    const idx = pgState.pgTenants.findIndex(t => t.id === pgTenantId);
    if (idx === -1) throw new Error('PG Tenant not found.');
    const tenant = pgState.pgTenants[idx];
    const now = new Date().toISOString();

    delete pgState._demoTempCredVault[pgTenantId];
    pgState.pgTenants[idx] = {
      ...tenant,
      isFirstLogin: false,
      hasTempCredentialVault: false,
      firstLoginCompletedAt: now,
      updatedAt: now
    };
    const uIdx = (pgState.linkedUsers || []).findIndex(u => u.uid === tenant.tenantAuthUid || u.id === tenant.tenantAuthUid);
    if (uIdx !== -1) {
      pgState.linkedUsers[uIdx] = { ...pgState.linkedUsers[uIdx], isFirstLogin: false, updatedAt: now };
    }
    notifyRender();
    return pgState.pgTenants[idx];
  }

  // =========================================================================
  // PG BED VACATE / TENANT CHECKOUT & FINAL FINANCIAL SETTLEMENT
  // =========================================================================
  function generateNextPgVacateNumber(existingVacates) {
    const ym = new Date().toISOString().slice(0, 7).replace('-', '');
    const used = new Set((existingVacates || pgState.pgVacates || []).map(v => String(v.vacateNumber || '')));
    let seq = (existingVacates || pgState.pgVacates || []).length + 1;
    while (used.has(`PGVAC-${ym}-${String(seq).padStart(4, '0')}`)) {
      seq += 1;
    }
    return `PGVAC-${ym}-${String(seq).padStart(4, '0')}`;
  }

  function computePgCheckoutRentBreakdown(tenant, vacatingDate) {
    if (!tenant) throw new Error('PG Tenant not found.');
    const cleanVacate = String(vacatingDate || '').trim();
    const m = cleanVacate.match(/^(\d{4})-(0[1-9]|1[0-2])-(\d{2})$/);
    if (!m) {
      throw new Error('Please enter a valid vacating date in YYYY-MM-DD format.');
    }
    const year = Number(m[1]);
    const month = Number(m[2]);
    const vacatingDay = Number(m[3]);
    const totalDaysInMonth = getDaysInCalendarMonth(year, month);
    if (vacatingDay < 1 || vacatingDay > totalDaysInMonth) {
      throw new Error(`Invalid vacating day ${vacatingDay} for ${year}-${pad2Digits(month)} (month has ${totalDaysInMonth} days).`);
    }

    const moveInDate = String(tenant.moveInDate || tenant.allocationDate || '').trim();
    if (moveInDate && /^\d{4}-\d{2}-\d{2}$/.test(moveInDate) && cleanVacate < moveInDate) {
      throw new Error(`Vacating date (${cleanVacate}) cannot be earlier than move-in date (${moveInDate}).`);
    }

    const vacatingMonth = `${year}-${pad2Digits(month)}`;
    const moveInMonth = moveInDate ? moveInDate.slice(0, 7) : '';
    const moveInDay = moveInDate && moveInMonth === vacatingMonth
      ? Math.min(totalDaysInMonth, Math.max(1, Number(moveInDate.slice(8, 10)) || 1))
      : 1;

    const occupiedStartDay = moveInDay;
    const occupiedEndDay = vacatingDay;
    const occupiedDays = Math.max(1, occupiedEndDay - occupiedStartDay + 1);

    // Use existing transfer-aware monthly billing plan (preserves historical rent & mid-month transfers)
    const plan = resolveTenantBillingPlanForMonth(tenant, vacatingMonth);
    const segments = [];
    let proratedCurrentMonthRent = 0;

    if (plan && plan.prorationDetails && Array.isArray(plan.prorationDetails.segments) && plan.prorationDetails.segments.length > 0) {
      for (const seg of plan.prorationDetails.segments) {
        const segStartDay = Math.max(occupiedStartDay, Number(String(seg.startDate).slice(8, 10)) || 1);
        const segEndDay = Math.min(occupiedEndDay, Number(String(seg.endDate).slice(8, 10)) || totalDaysInMonth);
        if (segEndDay >= segStartDay) {
          const daysInRange = segEndDay - segStartDay + 1;
          const segMonthlyRent = Math.max(0, Number(seg.monthlyRent) || 0);
          const segAmount = (daysInRange === totalDaysInMonth)
            ? segMonthlyRent
            : Math.round((segMonthlyRent * daysInRange) / totalDaysInMonth);
          proratedCurrentMonthRent += segAmount;
          segments.push({
            startDate: `${vacatingMonth}-${pad2Digits(segStartDay)}`,
            endDate: `${vacatingMonth}-${pad2Digits(segEndDay)}`,
            days: daysInRange,
            monthlyRent: segMonthlyRent,
            sharingType: seg.sharingType || tenant.sharingType,
            foodPreference: seg.foodPreference || tenant.foodPreference,
            pgName: seg.pgName || tenant.pgName,
            roomNumber: seg.roomNumber || tenant.roomNumber,
            bedNumber: seg.bedNumber || tenant.bedNumber,
            proratedAmount: segAmount
          });
        }
      }
    } else {
      const monthlyRent = Math.max(0, Number(plan ? plan.currentRent : (tenant.applicableMonthlyRent ?? tenant.monthlyRent ?? 0)) || 0);
      proratedCurrentMonthRent = occupiedDays === totalDaysInMonth
        ? monthlyRent
        : Math.round((monthlyRent * occupiedDays) / totalDaysInMonth);
      segments.push({
        startDate: `${vacatingMonth}-${pad2Digits(occupiedStartDay)}`,
        endDate: cleanVacate,
        days: occupiedDays,
        monthlyRent,
        sharingType: (plan && plan.sharingType) || tenant.sharingType,
        foodPreference: (plan && plan.foodPreference) || tenant.foodPreference,
        pgName: tenant.pgName || '',
        roomNumber: tenant.roomNumber || '',
        bedNumber: tenant.bedNumber || '',
        proratedAmount: proratedCurrentMonthRent
      });
    }

    return {
      vacatingDate: cleanVacate,
      vacatingMonth,
      moveInDate,
      occupiedStartDate: `${vacatingMonth}-${pad2Digits(occupiedStartDay)}`,
      occupiedEndDate: cleanVacate,
      occupiedDays,
      totalDaysInMonth,
      fullMonthApplicableRent: Math.max(0, Number(plan ? plan.currentRent : (tenant.applicableMonthlyRent ?? tenant.monthlyRent ?? 0)) || 0),
      proratedCurrentMonthRent,
      hadTransfersInVacatingMonth: segments.length > 1,
      segments
    };
  }

  function previewPgTenantVacateSettlement(payload) {
    if (!payload || !payload.pgTenantId) {
      throw new Error('PG Tenant ID is required for checkout preview.');
    }
    const tenant = (pgState.pgTenants || []).find(t => t.id === payload.pgTenantId);
    if (!tenant) throw new Error('PG Tenant not found.');

    const currentUser = getAuthUser();
    const callerOwnerId = payload.ownerId || (currentUser ? currentUser.uid : null);
    if (!isDemo() && callerOwnerId && tenant.ownerId && tenant.ownerId !== callerOwnerId) {
      throw new Error('Unauthorized: Cross-owner checkout access denied.');
    }
    if (tenant.status === 'vacated') {
      throw new Error(`${tenant.name} has already been checked out.`);
    }
    if ((pgState.pgVacates || []).some(v => v.pgTenantId === tenant.id && v.status !== 'cancelled')) {
      throw new Error(`Duplicate checkout prevented: ${tenant.name} already has a completed vacate record.`);
    }
    if (!tenant.bedId) {
      throw new Error(`${tenant.name} does not have an active bed allocation.`);
    }

    const pg = (pgState.pgProperties || []).find(p => p.id === tenant.pgId) || null;
    const room = (pgState.pgRooms || []).find(r => r.id === tenant.roomId) || null;
    const bed = (pgState.pgBeds || []).find(b => b.id === tenant.bedId) || null;
    if (!bed || bed.status !== 'occupied' || bed.currentTenantId !== tenant.id) {
      throw new Error(`Bed ${tenant.bedNumber || ''} is not currently occupied by ${tenant.name}.`);
    }

    const vacatingDate = String(payload.vacatingDate || new Date().toISOString().split('T')[0]).trim();
    const rentBreakdown = computePgCheckoutRentBreakdown(tenant, vacatingDate);
    const { vacatingMonth, occupiedDays, totalDaysInMonth, proratedCurrentMonthRent } = rentBreakdown;

    // Bills analysis: never alter already finalized historical bills
    const decoratedBills = decoratePgBillsForTenant(getPgTenantBills(tenant.id));
    const priorOutstandingBills = decoratedBills.filter(b => b.billingMonth < vacatingMonth && b.currentBillRemaining > 0);
    const previousBillsDue = priorOutstandingBills.reduce((s, b) => s + Math.max(0, Number(b.currentBillRemaining) || 0), 0);

    const existingVacatingMonthBill = decoratedBills.find(b => b.billingMonth === vacatingMonth) || null;
    const currentMonthAlreadyBilled = Boolean(existingVacatingMonthBill);
    let currentMonthRentDue = 0;
    let currentMonthOverbillCredit = 0;

    if (existingVacatingMonthBill) {
      // Month was already billed for full rent; historical bill remains immutable.
      // Charge remaining unpaid balance on that bill and credit back any unused post-vacate days!
      currentMonthRentDue = Math.max(0, Number(existingVacatingMonthBill.currentBillRemaining) || 0);
      const billedCurrentRent = Math.max(0, Number(existingVacatingMonthBill.currentRent) || 0);
      currentMonthOverbillCredit = Math.max(0, billedCurrentRent - proratedCurrentMonthRent);
    } else {
      currentMonthRentDue = proratedCurrentMonthRent;
      currentMonthOverbillCredit = 0;
    }

    // Utility & Other Charges
    const elecType = String(tenant.electricityBillType || (pg && pg.electricityBillType) || 'included').toLowerCase();
    const elecRate = Number(tenant.electricityRatePerUnit ?? (pg && pg.electricityRatePerUnit) ?? 0);
    const elecFixedMonthly = Number(tenant.electricityFixedAmount ?? (pg && pg.electricityFixedAmount) ?? 0);
    const initialElecReading = tenant.initialMeterReading !== undefined && tenant.initialMeterReading !== null && tenant.initialMeterReading !== ''
      ? Number(tenant.initialMeterReading)
      : null;

    let finalElectricityReading = null;
    let electricityUnitsConsumed = 0;
    let electricityCharge = 0;

    if (elecType === 'metered' || elecType === 'per_unit' || elecType === 'unit' || elecRate > 0) {
      if (payload.finalElectricityReading !== undefined && payload.finalElectricityReading !== null && String(payload.finalElectricityReading).trim() !== '') {
        finalElectricityReading = Number(payload.finalElectricityReading);
        if (Number.isNaN(finalElectricityReading) || finalElectricityReading < 0) {
          throw new Error('Final Electricity Meter Reading must be a valid non-negative number.');
        }
        const baseReading = initialElecReading !== null ? initialElecReading : 0;
        if (finalElectricityReading < baseReading) {
          throw new Error(`Final Electricity Meter Reading (${finalElectricityReading}) cannot be lower than initial reading (${baseReading}).`);
        }
        electricityUnitsConsumed = Math.max(0, finalElectricityReading - baseReading);
        electricityCharge = payload.electricityCharge !== undefined && payload.electricityCharge !== ''
          ? Math.max(0, Math.round(Number(payload.electricityCharge) || 0))
          : Math.round(electricityUnitsConsumed * Math.max(0, elecRate));
      } else if (payload.electricityCharge !== undefined && payload.electricityCharge !== '') {
        electricityCharge = Math.max(0, Math.round(Number(payload.electricityCharge) || 0));
      }
    } else if (elecType === 'fixed' && elecFixedMonthly > 0) {
      const defaultProratedElec = occupiedDays === totalDaysInMonth
        ? Math.round(elecFixedMonthly)
        : Math.round((elecFixedMonthly * occupiedDays) / totalDaysInMonth);
      electricityCharge = payload.electricityCharge !== undefined && payload.electricityCharge !== ''
        ? Math.max(0, Math.round(Number(payload.electricityCharge) || 0))
        : defaultProratedElec;
    } else if (payload.electricityCharge !== undefined && payload.electricityCharge !== '') {
      electricityCharge = Math.max(0, Math.round(Number(payload.electricityCharge) || 0));
    }

    const finalWaterReading = payload.finalWaterReading !== undefined && payload.finalWaterReading !== null && String(payload.finalWaterReading).trim() !== ''
      ? Number(payload.finalWaterReading)
      : null;
    if (finalWaterReading !== null && (Number.isNaN(finalWaterReading) || finalWaterReading < 0)) {
      throw new Error('Final Water Meter Reading must be a valid non-negative number.');
    }
    const waterCharge = Math.max(0, Math.round(Number(payload.waterCharge || 0) || 0));
    const otherCharges = Math.max(0, Math.round(Number(payload.otherCharges || 0) || 0));

    // Ledger balances (Advance Rent & Security Deposit kept strictly separate)
    const ledger = computeTenantAdvanceLedger(tenant.id);
    const availableAdvanceBalance = ledger.availableAdvanceBalance;
    const availableAdvanceCredits = ledger.availableCreditBalance;
    const pendingTransferAdjustmentCharge = ledger.pendingAdjustmentCharge;
    const securityDepositHeld = ledger.securityDepositHeld;

    const vacatingDay = Math.max(1, Number(String(vacatingDate).slice(8, 10)) || 1);
    const eligibleRemainingDays = Math.max(0, totalDaysInMonth - vacatingDay);
    const applicableMonthlyRent = rentBreakdown.fullMonthApplicableRent;
    const dailyRent = totalDaysInMonth > 0 ? Math.round((applicableMonthlyRent / totalDaysInMonth) * 100) / 100 : 0;

    // Determine Current Outstanding Rent & Eligible Unused Prepaid Rent
    // Rule: Prepaid room rent is normally non-refundable and NEVER auto-used to settle old bills.
    currentMonthRentDue = 0;
    let eligibleUnusedAdvanceRefund = 0;

    if (existingVacatingMonthBill) {
      currentMonthRentDue = Math.max(0, Number(existingVacatingMonthBill.currentBillRemaining) || 0);
      const paidTowardCurrentMonth = Math.max(0, Number(existingVacatingMonthBill.currentBillPaid ?? existingVacatingMonthBill.paidAmount ?? 0) || 0);
      if (paidTowardCurrentMonth > rentBreakdown.proratedCurrentMonthRent) {
        const capByDays = Math.round((applicableMonthlyRent * eligibleRemainingDays) / totalDaysInMonth);
        eligibleUnusedAdvanceRefund = Math.min(capByDays, paidTowardCurrentMonth - rentBreakdown.proratedCurrentMonthRent);
      }
    } else if (availableAdvanceBalance > 0) {
      // Unbilled month with prepaid advance rent: prepaid advance covers occupied days first
      if (availableAdvanceBalance >= rentBreakdown.proratedCurrentMonthRent) {
        currentMonthRentDue = 0;
        const prepaidPool = Math.min(applicableMonthlyRent, availableAdvanceBalance);
        const capByDays = Math.round((prepaidPool * eligibleRemainingDays) / totalDaysInMonth);
        eligibleUnusedAdvanceRefund = Math.min(capByDays, Math.max(0, availableAdvanceBalance - rentBreakdown.proratedCurrentMonthRent));
      } else {
        currentMonthRentDue = Math.max(0, rentBreakdown.proratedCurrentMonthRent - availableAdvanceBalance);
        eligibleUnusedAdvanceRefund = 0;
      }
    } else {
      // No prepaid rent and unbilled month: charge occupied days only; never refund unpaid rent
      currentMonthRentDue = rentBreakdown.proratedCurrentMonthRent;
      eligibleUnusedAdvanceRefund = 0;
    }

    const totalGrossDues =
      previousBillsDue +
      currentMonthRentDue +
      pendingTransferAdjustmentCharge +
      electricityCharge +
      waterCharge +
      otherCharges;

    // Default PG Rule: Advance Rent Refund toggle is OFF by default.
    const refundUnusedAdvanceRent = Boolean(payload.refundUnusedAdvanceRent);
    const refundableAdvanceBalance = refundUnusedAdvanceRent ? eligibleUnusedAdvanceRefund : 0;

    // Advance Rent is NOT automatically used to settle old outstanding bills.
    const advanceAndCreditsAppliedToDues = 0;
    const remainingDuesAfterAdvance = totalGrossDues;

    // Security Deposit is NEVER silently consumed without explicit settlement flag
    const adjustDepositAgainstDues = payload.adjustDepositAgainstDues !== undefined
      ? Boolean(payload.adjustDepositAgainstDues)
      : true;
    const depositAdjustedToDues = adjustDepositAgainstDues
      ? Math.min(remainingDuesAfterAdvance, securityDepositHeld)
      : 0;

    const netDueFromTenant = Math.max(0, remainingDuesAfterAdvance - depositAdjustedToDues);
    const refundableDepositBalance = Math.max(0, securityDepositHeld - depositAdjustedToDues);
    const totalRefundableToTenant = refundableDepositBalance + refundableAdvanceBalance;

    const netDirection = netDueFromTenant > 0
      ? 'collect'
      : (totalRefundableToTenant > 0 ? 'refund' : 'settled');

    return {
      tenant,
      pg,
      room,
      bed,
      vacatingDate,
      vacatingMonth,
      electricityBillType: elecType,
      electricityRatePerUnit: elecRate,
      electricityFixedAmount: elecFixedMonthly,
      initialElectricityReading: initialElecReading,
      finalElectricityReading,
      electricityUnitsConsumed,
      finalWaterReading,
      rentBreakdown,
      applicableMonthlyRent,
      totalDaysInMonth,
      occupiedDays: rentBreakdown.occupiedDays,
      eligibleRemainingDays,
      dailyRent,
      refundUnusedAdvanceRent,
      eligibleUnusedAdvanceRefund,
      previousBillsDue,
      priorOutstandingBillIds: priorOutstandingBills.map(b => b.id),
      currentMonthAlreadyBilled,
      existingVacatingMonthBillId: existingVacatingMonthBill ? existingVacatingMonthBill.id : null,
      existingVacatingMonthBillNumber: existingVacatingMonthBill ? existingVacatingMonthBill.billNumber : null,
      currentMonthRentDue,
      currentMonthOverbillCredit: eligibleUnusedAdvanceRefund,
      pendingTransferAdjustmentCharge,
      electricityCharge,
      waterCharge,
      otherCharges,
      totalGrossDues,
      availableAdvanceBalance,
      availableAdvanceCredits,
      totalRentAndAdvanceCredits: eligibleUnusedAdvanceRefund,
      advanceAndCreditsAppliedToDues,
      remainingDuesAfterAdvance,
      unusedAdvanceExcess: refundableAdvanceBalance,
      securityDepositHeld,
      adjustDepositAgainstDues,
      depositAdjustedToDues,
      netDueFromTenant,
      refundableAdvanceBalance,
      refundableDepositBalance,
      totalRefundableToTenant,
      netDirection
    };
  }

  async function executePgTenantVacate(payload) {
    if (!payload || !payload.pgTenantId || !payload.vacatingDate) {
      throw new Error('Tenant and Vacating Date are required to complete checkout.');
    }
    const reason = String(payload.reason || '').trim();
    if (!reason) {
      throw new Error('Reason for leaving is required.');
    }
    const idempotencyKey = payload.idempotencyKey ? String(payload.idempotencyKey).trim() : null;
    if (idempotencyKey && (pgState.pgVacates || []).some(v => v.idempotencyKey === idempotencyKey)) {
      throw new Error('Duplicate checkout submission prevented.');
    }

    const preview = previewPgTenantVacateSettlement(payload);
    const {
      tenant, pg, room, bed, vacatingDate, vacatingMonth,
      netDueFromTenant, totalRefundableToTenant, refundableAdvanceBalance, refundableDepositBalance,
      depositAdjustedToDues, advanceAndCreditsAppliedToDues, totalGrossDues,
      availableAdvanceBalance, availableAdvanceCredits, currentMonthOverbillCredit, securityDepositHeld
    } = preview;

    const rawAction = String(payload.settlementAction || (
      netDueFromTenant > 0 ? 'collect' : (totalRefundableToTenant > 0 ? 'refund' : 'adjust')
    )).trim().toLowerCase();

    if (!['refund', 'adjust', 'collect'].includes(rawAction)) {
      throw new Error('Invalid checkout settlement option. Choose Refund, Adjust, or Collect.');
    }
    if (rawAction === 'refund' && totalRefundableToTenant <= 0 && netDueFromTenant > 0) {
      throw new Error(`Cannot select Refund when ₹${netDueFromTenant.toLocaleString('en-IN')} is still payable by the tenant.`);
    }
    if (rawAction === 'collect' && netDueFromTenant <= 0) {
      throw new Error('No net collection is required when dues are already covered by advance/deposit.');
    }

    const paymentDate = String(payload.paymentDate || vacatingDate).trim();
    const ownerNotes = String(payload.ownerNotes || '').trim();
    let collectedAmount = 0;
    let pendingBalanceAfterCheckout = 0;
    let refundedAdvanceAmount = 0;
    let refundedDepositAmount = 0;
    let carriedCreditAmount = 0;
    let paymentMethod = null;
    let transactionReference = null;
    let settlementStatus = 'settled';

    if (netDueFromTenant > 0) {
      const allowPartial = Boolean(payload.allowPartialCollection);
      const rawCollect = payload.collectedAmount !== undefined && payload.collectedAmount !== ''
        ? Number(payload.collectedAmount)
        : (allowPartial ? 0 : netDueFromTenant);
      if (Number.isNaN(rawCollect) || rawCollect < 0) {
        throw new Error('Collected amount cannot be negative.');
      }
      if (rawCollect > netDueFromTenant) {
        throw new Error(`Collected amount (₹${rawCollect.toLocaleString('en-IN')}) exceeds net payable dues (₹${netDueFromTenant.toLocaleString('en-IN')}).`);
      }
      if (rawCollect <= 0 && !allowPartial) {
        throw new Error(`Please collect ₹${netDueFromTenant.toLocaleString('en-IN')} or explicitly mark pending collection.`);
      }
      if (rawCollect > 0) {
        const val = validatePaymentMethodAndRef(payload.paymentMethod || 'UPI', payload.transactionReference, rawCollect, 'Checkout Due Collection');
        paymentMethod = val.paymentMethod;
        transactionReference = val.transactionReference;
      }
      collectedAmount = rawCollect;
      pendingBalanceAfterCheckout = Math.max(0, netDueFromTenant - rawCollect);
      settlementStatus = pendingBalanceAfterCheckout === 0 ? 'collected_settled' : 'pending_collection';
    }
    if (totalRefundableToTenant > 0) {
      if (rawAction === 'adjust' && payload.carryForwardExcessAsCredit === true) {
        carriedCreditAmount = totalRefundableToTenant;
        paymentMethod = paymentMethod || 'Credit Adjustment';
        if (netDueFromTenant === 0) settlementStatus = 'adjusted_credit';
      } else {
        const rawRefund = payload.refundAmount !== undefined && payload.refundAmount !== ''
          ? Number(payload.refundAmount)
          : totalRefundableToTenant;
        if (Number.isNaN(rawRefund) || rawRefund <= 0 || rawRefund > totalRefundableToTenant) {
          throw new Error(`Refund amount must be between ₹1 and ₹${totalRefundableToTenant.toLocaleString('en-IN')}.`);
        }
        const val = validatePaymentMethodAndRef(payload.paymentMethod || 'UPI', payload.transactionReference, rawRefund, 'Checkout Refund');
        paymentMethod = val.paymentMethod;
        transactionReference = val.transactionReference;
        // Allocate refund transparently across Security Deposit & Advance Balance without mixing
        refundedDepositAmount = Math.min(refundableDepositBalance, rawRefund);
        refundedAdvanceAmount = Math.max(0, Math.min(refundableAdvanceBalance, rawRefund - refundedDepositAmount));
        carriedCreditAmount = Math.max(0, totalRefundableToTenant - rawRefund);
        if (netDueFromTenant === 0) {
          settlementStatus = carriedCreditAmount > 0 ? 'partially_refunded' : 'refunded_settled';
        }
      }
    }

    const user = getAuthUser();
    const ownerId = payload.ownerId || tenant.ownerId || (user ? user.uid : 'demo-user-1');
    const now = new Date().toISOString();
    const vacateNumber = generateNextPgVacateNumber(pgState.pgVacates);
    const vacateId = idempotencyKey
      ? `pgvac_${idempotencyKey.replace(/[^a-zA-Z0-9_-]/g, '_')}`
      : `pgvac_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const vacateDoc = {
      vacateNumber,
      ownerId,
      pgId: tenant.pgId,
      pgName: (pg && pg.name) || tenant.pgName || 'PG',
      roomId: tenant.roomId,
      roomNumber: tenant.roomNumber || (room ? room.roomNumber : '—'),
      floor: tenant.floor || (room ? room.floor : '1st Floor'),
      bedId: tenant.bedId,
      bedNumber: tenant.bedNumber || (bed ? bed.bedNumber : '—'),
      pgTenantId: tenant.id,
      tenantName: tenant.name,
      tenantMobile: tenant.mobileNumber || tenant.mobile || '',
      tenantAuthUid: tenant.tenantAuthUid || null,
      moveInDate: tenant.moveInDate || tenant.allocationDate || '',
      vacatingDate,
      vacatingMonth,
      reason,
      ownerNotes,
      sharingType: tenant.sharingType || '',
      foodPreference: tenant.foodPreference || '',
      applicableMonthlyRent: preview.rentBreakdown.fullMonthApplicableRent,
      occupiedDaysInVacatingMonth: preview.rentBreakdown.occupiedDays,
      totalDaysInVacatingMonth: preview.rentBreakdown.totalDaysInMonth,
      proratedCurrentMonthRent: preview.rentBreakdown.proratedCurrentMonthRent,
      electricityBillType: preview.electricityBillType,
      initialElectricityReading: preview.initialElectricityReading,
      finalElectricityReading: preview.finalElectricityReading,
      electricityUnitsConsumed: preview.electricityUnitsConsumed,
      finalWaterReading: preview.finalWaterReading,
      settlementBreakdown: {
        previousBillsDue: preview.previousBillsDue,
        currentMonthRentDue: preview.currentMonthRentDue,
        currentMonthOverbillCredit,
        refundUnusedAdvanceRent: preview.refundUnusedAdvanceRent,
        eligibleRemainingDays: preview.eligibleRemainingDays,
        dailyRent: preview.dailyRent,
        eligibleUnusedAdvanceRefund: preview.eligibleUnusedAdvanceRefund,
        pendingTransferAdjustmentCharge: preview.pendingTransferAdjustmentCharge,
        electricityCharge: preview.electricityCharge,
        waterCharge: preview.waterCharge,
        otherCharges: preview.otherCharges,
        totalGrossDues,
        availableAdvanceBalance,
        availableAdvanceCredits,
        advanceAndCreditsAppliedToDues,
        securityDepositHeld,
        adjustDepositAgainstDues: preview.adjustDepositAgainstDues,
        depositAdjustedToDues,
        netDueFromTenant,
        refundableAdvanceBalance,
        refundableDepositBalance,
        totalRefundableToTenant
      },
      settlementAction: rawAction,
      settlementStatus,
      collectedAmount,
      pendingBalanceAfterCheckout,
      refundedAdvanceAmount,
      refundedDepositAmount,
      totalRefundedAmount: refundedAdvanceAmount + refundedDepositAmount,
      carriedCreditAmount,
      paymentMethod,
      transactionReference,
      paymentDate,
      status: 'completed',
      idempotencyKey,
      createdAt: now
    };

    const paymentEntries = [];
    const ledgerEntries = [];

    if (collectedAmount > 0) {
      paymentEntries.push({
        ownerId,
        pgId: tenant.pgId,
        roomId: tenant.roomId,
        bedId: tenant.bedId,
        pgTenantId: tenant.id,
        tenantName: tenant.name,
        tenantAuthUid: tenant.tenantAuthUid || null,
        vacateId,
        vacateNumber,
        paymentCategory: 'checkout_due_collection',
        billingPeriod: vacatingMonth,
        expectedAmount: netDueFromTenant,
        amount: collectedAmount,
        paymentDate,
        paymentMethod,
        paymentStatusAtTime: pendingBalanceAfterCheckout === 0 ? 'paid' : 'partial',
        transactionReference,
        notes: `Checkout final dues collection ${vacateNumber} (${vacatingDate})`,
        createdAt: now
      });
      ledgerEntries.push({
        ownerId, pgId: tenant.pgId, pgTenantId: tenant.id, tenantAuthUid: tenant.tenantAuthUid || null,
        vacateId, vacateNumber, transactionType: 'checkout_due_collection',
        amount: collectedAmount, transactionDate: paymentDate, paymentMethod, transactionReference,
        status: 'completed', notes: `Checkout collection ${vacateNumber}`, createdAt: now
      });
    }

    if (advanceAndCreditsAppliedToDues > 0) {
      ledgerEntries.push({
        ownerId, pgId: tenant.pgId, pgTenantId: tenant.id, tenantAuthUid: tenant.tenantAuthUid || null,
        vacateId, vacateNumber, transactionType: 'checkout_advance_utilization',
        amount: advanceAndCreditsAppliedToDues, transactionDate: vacatingDate,
        paymentMethod: 'Advance Adjustment', transactionReference: null,
        status: 'completed', notes: `Standing advance/credits applied to final checkout dues (${vacateNumber})`, createdAt: now
      });
    }

    if (depositAdjustedToDues > 0) {
      ledgerEntries.push({
        ownerId, pgId: tenant.pgId, pgTenantId: tenant.id, tenantAuthUid: tenant.tenantAuthUid || null,
        vacateId, vacateNumber, transactionType: 'security_deposit_adjustment',
        amount: depositAdjustedToDues, transactionDate: vacatingDate,
        paymentMethod: 'Deposit Adjustment', transactionReference: null,
        status: 'completed', notes: `Security deposit explicitly adjusted against checkout dues (${vacateNumber})`, createdAt: now
      });
    }

    if (refundedAdvanceAmount > 0) {
      paymentEntries.push({
        ownerId, pgId: tenant.pgId, roomId: tenant.roomId, bedId: tenant.bedId,
        pgTenantId: tenant.id, tenantName: tenant.name, tenantAuthUid: tenant.tenantAuthUid || null,
        vacateId, vacateNumber, paymentCategory: 'advance_rent_refund',
        billingPeriod: vacatingMonth, expectedAmount: refundableAdvanceBalance,
        amount: refundedAdvanceAmount, paymentDate, paymentMethod,
        paymentStatusAtTime: 'refunded', transactionReference,
        notes: `Checkout advance refund ${vacateNumber}`, createdAt: now
      });
      ledgerEntries.push({
        ownerId, pgId: tenant.pgId, pgTenantId: tenant.id, tenantAuthUid: tenant.tenantAuthUid || null,
        vacateId, vacateNumber, transactionType: 'advance_rent_refund',
        amount: refundedAdvanceAmount, transactionDate: paymentDate, paymentMethod, transactionReference,
        status: 'completed', notes: `Checkout advance refund ${vacateNumber}`, createdAt: now
      });
    }

    if (refundedDepositAmount > 0) {
      paymentEntries.push({
        ownerId, pgId: tenant.pgId, roomId: tenant.roomId, bedId: tenant.bedId,
        pgTenantId: tenant.id, tenantName: tenant.name, tenantAuthUid: tenant.tenantAuthUid || null,
        vacateId, vacateNumber, paymentCategory: 'security_deposit_refund',
        billingPeriod: null, expectedAmount: refundableDepositBalance,
        amount: refundedDepositAmount, paymentDate, paymentMethod,
        paymentStatusAtTime: 'refunded', transactionReference,
        notes: `Checkout security deposit refund ${vacateNumber}`, createdAt: now
      });
      ledgerEntries.push({
        ownerId, pgId: tenant.pgId, pgTenantId: tenant.id, tenantAuthUid: tenant.tenantAuthUid || null,
        vacateId, vacateNumber, transactionType: 'security_deposit_refund',
        amount: refundedDepositAmount, transactionDate: paymentDate, paymentMethod, transactionReference,
        status: 'completed', notes: `Checkout security deposit refund ${vacateNumber}`, createdAt: now
      });
    }

    const availableCredits = (pgState.pgAdvanceCredits || []).filter(c => c.pgTenantId === tenant.id && c.status === 'available');
    const pendingAdjustments = (pgState.pgTransferAdjustments || []).filter(a => a.pgTenantId === tenant.id && a.status === 'pending');

    // Reconcile settled dues FIFO against outstanding PG bills (without altering historical rent/previousDue)
    const tenantBillsRaw = (pgState.pgBills || []).filter(b => b.pgTenantId === tenant.id && b.status !== 'cancelled');
    const decoratedAllBills = decoratePgBillsForTenant(tenantBillsRaw);
    const eligibleBillsForSettlement = decoratedAllBills.filter(b =>
      b.billingMonth <= vacatingMonth &&
      (b.currentBillRemaining > 0 || (decoratedAllBills[0] && b.id === decoratedAllBills[0].id && b.previousDueRemaining > 0))
    );

    const totalFundsSettlingDues = depositAdjustedToDues + collectedAmount;
    let remainingToAllocateToBills = totalFundsSettlingDues;
    const billSettlementMutations = [];

    for (const decBill of eligibleBillsForSettlement) {
      if (remainingToAllocateToBills <= 0) break;
      const origDoc = tenantBillsRaw.find(b => b.id === decBill.id);
      if (!origDoc) continue;
      if (origDoc.vacateSettlementId && origDoc.vacateSettlementId === vacateId) continue;

      const isOldestWithPriorOpening = decoratedAllBills[0] && decBill.id === decoratedAllBills[0].id && decBill.previousDueRemaining > 0;
      const capOnThisBill = isOldestWithPriorOpening
        ? (decBill.currentBillRemaining + decBill.previousDueRemaining)
        : decBill.currentBillRemaining;
      const settledSlice = Math.min(remainingToAllocateToBills, capOnThisBill);
      if (settledSlice <= 0) continue;

      remainingToAllocateToBills -= settledSlice;
      const nextPaidAmount = Number(origDoc.paidAmount || 0) + settledSlice;
      const targetCap = (decoratedAllBills[0] && origDoc.id === decoratedAllBills[0].id) ? decBill.totalPayable : decBill.netCurrentRent;
      const nextRemainingAmount = Math.max(0, targetCap - nextPaidAmount);
      const nextPaymentStatus = nextRemainingAmount === 0 ? 'paid' : 'partial';

      billSettlementMutations.push({
        billId: origDoc.id,
        billNumber: origDoc.billNumber,
        billingMonth: origDoc.billingMonth,
        originalRemaining: capOnThisBill,
        settledAmount: settledSlice,
        nextPaidAmount,
        nextRemainingAmount,
        nextPaymentStatus,
        nextVacateSettledAmount: Number(origDoc.vacateSettledAmount || 0) + settledSlice
      });
    }

    const billAllocationsSummary = billSettlementMutations.map(m => ({
      billId: m.billId,
      billNumber: m.billNumber,
      billingMonth: m.billingMonth,
      originalRemaining: m.originalRemaining,
      settledAmount: m.settledAmount,
      remainingAfterCheckout: m.nextRemainingAmount,
      paymentStatusAfter: m.nextPaymentStatus
    }));
    vacateDoc.billSettlementAllocations = billAllocationsSummary;
    if (billAllocationsSummary.length > 0) {
      ledgerEntries.forEach(le => {
        if (le.transactionType === 'checkout_advance_utilization' || le.transactionType === 'security_deposit_adjustment' || le.transactionType === 'checkout_due_collection') {
          le.settledBills = billAllocationsSummary;
        }
      });
    }

    const advanceUtilizedFromStanding = Math.min(availableAdvanceBalance, advanceAndCreditsAppliedToDues);
    const tenantPatch = {
      status: 'vacated',
      vacatedAt: now,
      vacatingDate,
      vacateId,
      vacateNumber,
      vacateReason: reason,
      advanceUtilizedAmount: Number(tenant.advanceUtilizedAmount || 0) + advanceUtilizedFromStanding,
      advanceRefundedAmount: Number(tenant.advanceRefundedAmount || 0) + refundedAdvanceAmount,
      securityDepositRefundedAmount: Number(tenant.securityDepositRefundedAmount || 0) + refundedDepositAmount,
      securityDepositAdjustedAmount: Number(tenant.securityDepositAdjustedAmount || 0) + depositAdjustedToDues,
      checkoutPendingDues: pendingBalanceAfterCheckout,
      updatedAt: now
    };

    const fbDb = getDb();
    const createdPayments = [];
    const createdLedger = [];

    if (user && !isDemo() && fbDb) {
      const tenantRef = fbDb.collection('pg_tenants').doc(tenant.id);
      const bedRef = fbDb.collection('pg_beds').doc(bed.id);
      const vacateRef = fbDb.collection('pg_vacates').doc(vacateId);

      await fbDb.runTransaction(async (tx) => {
        const billRefs = billSettlementMutations.map(m => fbDb.collection('pg_bills').doc(m.billId));
        const [tSnap, bSnap, vSnap, ...billSnaps] = await Promise.all([
          tx.get(tenantRef),
          tx.get(bedRef),
          tx.get(vacateRef),
          ...billRefs.map(r => tx.get(r))
        ]);
        if (!tSnap.exists) throw new Error('Tenant record no longer exists.');
        const tData = tSnap.data() || {};
        if (tData.ownerId !== ownerId) throw new Error('Unauthorized owner access.');
        if (tData.status === 'vacated') throw new Error('Duplicate checkout prevented: tenant already vacated.');
        if (vSnap.exists) throw new Error('Duplicate checkout prevented.');
        if (!bSnap.exists || bSnap.data().currentTenantId !== tenant.id) {
          throw new Error('Bed occupancy changed concurrently. Refresh and try again.');
        }

        // Guard against duplicate settlement on already-settled bills
        billSnaps.forEach((bs, idx) => {
          if (bs.exists && bs.data().vacateSettlementId === vacateId) {
            throw new Error(`Bill ${billSettlementMutations[idx].billNumber} already reconciled for this checkout.`);
          }
        });

        tx.update(bedRef, {
          status: 'vacant',
          currentTenantId: null,
          currentTenantName: null,
          updatedAt: now
        });
        tx.update(tenantRef, tenantPatch);
        tx.set(vacateRef, vacateDoc);

        billSettlementMutations.forEach((m, idx) => {
          tx.update(billRefs[idx], {
            paidAmount: m.nextPaidAmount,
            remainingAmount: m.nextRemainingAmount,
            paymentStatus: m.nextPaymentStatus,
            settledViaVacate: true,
            vacateSettlementId: vacateId,
            vacateSettlementNumber: vacateNumber,
            vacateSettledAmount: m.nextVacateSettledAmount,
            vacateSettledAt: now,
            updatedAt: now
          });
        });

        availableCredits.forEach(c => {
          tx.update(fbDb.collection('pg_advance_credits').doc(c.id), {
            status: 'applied',
            appliedReason: 'checkout_settlement',
            vacateId,
            appliedAt: now,
            updatedAt: now
          });
        });

        pendingAdjustments.forEach(a => {
          tx.update(fbDb.collection('pg_transfer_adjustments').doc(a.id), {
            status: 'settled',
            vacateId,
            settledAt: now,
            updatedAt: now
          });
        });

        paymentEntries.forEach(p => {
          const pRef = fbDb.collection('pg_payments').doc();
          tx.set(pRef, p);
          createdPayments.push({ id: pRef.id, ...p });
        });

        ledgerEntries.forEach(l => {
          const lRef = fbDb.collection('pg_financial_ledger').doc();
          tx.set(lRef, l);
          createdLedger.push({ id: lRef.id, ...l });
        });
      });
    } else {
      // Demo / In-Memory Atomic Checkout
      const liveBed = pgState.pgBeds.find(b => b.id === bed.id);
      const liveTenant = pgState.pgTenants.find(t => t.id === tenant.id);
      if (!liveTenant || liveTenant.status === 'vacated') {
        throw new Error('Duplicate checkout prevented: tenant already vacated.');
      }
      if (!liveBed || liveBed.currentTenantId !== tenant.id) {
        throw new Error('Bed occupancy mismatch.');
      }
      liveBed.status = 'vacant';
      liveBed.currentTenantId = null;
      liveBed.currentTenantName = null;
      liveBed.updatedAt = now;

      Object.assign(liveTenant, tenantPatch);

      availableCredits.forEach(c => {
        c.status = 'applied';
        c.appliedReason = 'checkout_settlement';
        c.vacateId = vacateId;
        c.appliedAt = now;
        c.updatedAt = now;
      });
      pendingAdjustments.forEach(a => {
        a.status = 'settled';
        a.vacateId = vacateId;
        a.settledAt = now;
        a.updatedAt = now;
      });
      paymentEntries.forEach((p, idx) => {
        const pDoc = { id: `pgpay_vac_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`, ...p };
        pgState.pgPayments.push(pDoc);
        createdPayments.push(pDoc);
      });
      ledgerEntries.forEach((l, idx) => {
        const lDoc = { id: `pgled_vac_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`, ...l };
        pgState.pgFinancialLedger.push(lDoc);
        createdLedger.push(lDoc);
      });
      pgState.pgVacates.push({ id: vacateId, ...vacateDoc });
    }

    // Apply bill settlement mutations in local pgState consistently
    billSettlementMutations.forEach(m => {
      const bIdx = (pgState.pgBills || []).findIndex(b => b.id === m.billId);
      if (bIdx !== -1) {
        pgState.pgBills[bIdx] = {
          ...pgState.pgBills[bIdx],
          paidAmount: m.nextPaidAmount,
          remainingAmount: m.nextRemainingAmount,
          paymentStatus: m.nextPaymentStatus,
          settledViaVacate: true,
          vacateSettlementId: vacateId,
          vacateSettlementNumber: vacateNumber,
          vacateSettledAmount: m.nextVacateSettledAmount,
          vacateSettledAt: now,
          updatedAt: now
        };
      }
    });

    if (!pgState.pgVacates.some(v => v.id === vacateId)) {
      pgState.pgVacates.push({ id: vacateId, ...vacateDoc });
    }
    const localTenant = pgState.pgTenants.find(t => t.id === tenant.id);
    if (localTenant) Object.assign(localTenant, tenantPatch);
    const localBed = pgState.pgBeds.find(b => b.id === bed.id);
    if (localBed) {
      localBed.status = 'vacant';
      localBed.currentTenantId = null;
      localBed.currentTenantName = null;
      localBed.updatedAt = now;
    }

    notifyRender();
    return {
      vacateRecord: { id: vacateId, ...vacateDoc },
      tenant: localTenant || { ...tenant, ...tenantPatch },
      bed: localBed || bed,
      payments: createdPayments,
      ledgerEntries: createdLedger
    };
  }

  function getPgVacateHistory(pgIdFilter) {
    return (pgState.pgVacates || [])
      .filter(v => !pgIdFilter || pgIdFilter === 'all' || v.pgId === pgIdFilter)
      .slice()
      .sort((a, b) => String(b.vacatingDate || b.createdAt || '').localeCompare(String(a.vacatingDate || a.createdAt || '')));
  }

  function getPgTenantVacateRecord(pgTenantId) {
    return (pgState.pgVacates || []).find(v => v.pgTenantId === pgTenantId) || null;
  }

  function formatCompactINR(amount) {
    const n = Number(amount) || 0;
    if (n >= 100000) {
      return `₹${(n / 100000).toFixed(2).replace(/\.00$/, '')} L`;
    }
    return `₹${n.toLocaleString('en-IN')}`;
  }

  window.RentoraPGService = {
    state: pgState,
    DEMO_FIXTURES: PG_DEMO_FIXTURES,
    syncPgFromFirestore,
    clearPgData,
    loadPgDemoData,
    switchActivePgProperty,
    createPgProperty,
    updatePgProperty,
    deletePgProperty,
    createPgRoomWithBeds,
    updatePgRoomAndSyncBeds,
    deletePgRoom,
    detectDuplicatePgRooms,
    mergeDuplicatePgRooms,
    addPgBed,
    updatePgBed,
    deletePgBed,
    formatElectricityPlanSummary,
    getHydratedPgTenantProfile,
    syncMissingPgTenantFields,
    callPgCloudFunction,
    revealPgTenantTempPassword,
    resetPgTenantPassword,
    completePgTenantFirstLoginDemo,
    resolveSharingConfig,
    computeSharingDistribution,
    savePgSettings,
    computePgDashboardStats,
    computePgRoomOverview,
    getRecentPgTenants,
    registerPgTenantWithAllocation,
    updatePgTenantDetails,
    recordPgTenantPayment,
    togglePgTenantLoginStatus,
    getPgTenantPayments,
    normalizeIndianMobile,
    validateRequiredEmail,
    validateOptionalEmail,
    validateIdProofNumber,
    getIdProofSpec,
    ID_PROOF_SPECS,
    ALLOWED_PG_EMAIL_DOMAINS,
    PG_OCCUPATION_SUGGESTIONS,
    validatePaymentMethodAndRef,
    normalizeFoodAvailability,
    getAllowedFoodPreferences,
    normalizePgSharingConfigs,
    getPgSharingConfigs,
    resolveApplicableTenantRent,
    formatTenantAuthEmail,
    generateSecureTempPassword,
    computePaymentSectionState,
    validateBillingMonth,
    decoratePgBillsForTenant,
    decorateAllPgBills,
    calculatePgPreviousDue,
    getEligiblePgTenantsForBilling,
    generatePgBillForTenant,
    generateBulkPgBills,
    recordPgBillPayment,
    getPendingPgPayments,
    approvePendingPgPayment,
    rejectPendingPgPayment,
    getPgBillPayments,
    getPgTenantBills,
    computePgBillingSummary,
    getDaysInCalendarMonth,
    computeProratedRentBreakdown,
    computeNextBillingMonthFromDate,
    resolveTenantBillingPlanForMonth,
    computeTenantAdvanceLedger,
    previewPgBedTransferSettlement,
    executePgBedTransfer,
    getPgTenantTransferHistory,
    getOwnerPgTransferHistory,
    getPgTenantFinancialLedger,
    computePgCheckoutRentBreakdown,
    previewPgTenantVacateSettlement,
    executePgTenantVacate,
    getPgVacateHistory,
    getPgTenantVacateRecord,
    formatCompactINR
  };
})();
