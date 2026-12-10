const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const webRoot = path.resolve(__dirname, '..', '..');

function loadPgService() {
  const win = {
    __rentoraState: { isDemoMode: true, currentUser: { uid: 'owner-p2', email: 'p2@test.com' } },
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
  console.log('Running Rentora PG Phase 2 Room & Bed Management tests...\n');
  const svc = loadPgService();

  const pgA = await svc.createPgProperty({
    name: 'Shree Krishna PG',
    address: 'Sector 22, Noida',
    pgType: 'Boys',
    totalFloors: 3,
    totalRooms: 10,
    foodAvailability: 'With Food'
  });
  const pgB = await svc.createPgProperty({
    name: 'Ram PG',
    address: 'Malviya Nagar, Jaipur',
    pgType: 'Co-living',
    totalFloors: 2,
    totalRooms: 6,
    foodAvailability: 'Without Food'
  });

  svc.switchActivePgProperty(pgA.id);

  // 1. Create rooms: Single, Double, Triple, Custom (5 beds)
  const r101 = await svc.createPgRoomWithBeds({
    roomNumber: '101', floor: '1st Floor', sharingType: 'Single', defaultBedRent: 8500
  });
  assert.equal(r101.room.totalBeds, 1);
  assert.equal(r101.beds.length, 1);

  const r102 = await svc.createPgRoomWithBeds({
    roomNumber: '102', floor: '1st Floor', sharingType: 'Double', defaultBedRent: 6500
  });
  assert.equal(r102.room.totalBeds, 2);
  assert.equal(r102.beds.length, 2);

  const r103 = await svc.createPgRoomWithBeds({
    roomNumber: '103', floor: '2nd Floor', sharingType: 'Triple', defaultBedRent: 5500
  });
  assert.equal(r103.room.totalBeds, 3);
  assert.equal(r103.beds.length, 3);

  const r104 = await svc.createPgRoomWithBeds({
    roomNumber: '104', floor: '2nd Floor', sharingType: 'Custom', customSharingCount: 5, defaultBedRent: 4500
  });
  assert.equal(r104.room.sharingType, 'Custom');
  assert.equal(r104.room.totalBeds, 5);
  assert.equal(r104.beds.length, 5);
  console.log('PASS [P2-1]: Created Single, Double, Triple, and Custom (5-bed) rooms with individual beds.');

  // 2. Duplicate room validation within same PG (and allowed across different PGs)
  await assert.rejects(
    () => svc.createPgRoomWithBeds({ roomNumber: '101', floor: '1st Floor', sharingType: 'Single', defaultBedRent: 8000 }),
    /already exists/
  );
  const rB101 = await svc.createPgRoomWithBeds({
    pgId: pgB.id, roomNumber: '101', floor: '1st Floor', sharingType: 'Double', defaultBedRent: 7000
  });
  assert.equal(rB101.room.pgId, pgB.id);
  console.log('PASS [P2-2]: Duplicate room number blocked within same PG; allowed in separate PG.');

  // 3. Occupy Bed 1 & Bed 2 of Room 103 (simulating existing tenant allocation)
  const r103Beds = svc.state.pgBeds.filter(b => b.roomId === r103.room.id);
  r103Beds[0].status = 'occupied';
  r103Beds[0].currentTenantId = 't-103-1';
  r103Beds[0].currentTenantName = 'Rahul Sharma';
  r103Beds[1].status = 'occupied';
  r103Beds[1].currentTenantId = 't-103-2';
  r103Beds[1].currentTenantName = 'Aman Kumar';

  // 4. Prevent deletion of occupied room & occupied bed
  await assert.rejects(() => svc.deletePgRoom(r103.room.id), /occupied/);
  await assert.rejects(() => svc.deletePgBed(r103Beds[0].id), /occupied/);
  await assert.rejects(() => svc.updatePgBed(r103Beds[0].id, { status: 'vacant' }), /occupied/);
  console.log('PASS [P2-3]: Prevented deletion or status overwrite of occupied room and occupied bed.');

  // 5. Preserve tenant allocation on rent/label edit of occupied bed
  const editedOccBed = await svc.updatePgBed(r103Beds[0].id, { bedNumber: 'Bed 1A', monthlyRent: 5800 });
  assert.equal(editedOccBed.status, 'occupied');
  assert.equal(editedOccBed.currentTenantId, 't-103-1');
  assert.equal(editedOccBed.currentTenantName, 'Rahul Sharma');
  assert.equal(editedOccBed.monthlyRent, 5800);
  console.log('PASS [P2-4]: Preserved existing tenant allocation on occupied bed edit.');

  // 6. Safe sharing type changes
  // 6a. Increasing Double -> Triple creates 1 vacant bed
  const upRes = await svc.updatePgRoomAndSyncBeds(r102.room.id, {
    roomNumber: '102', floor: '1st Floor', sharingType: 'Triple', defaultBedRent: 6200, status: 'active'
  });
  assert.equal(upRes.addedBeds, 1);
  assert.equal(svc.state.pgBeds.filter(b => b.roomId === r102.room.id).length, 3);

  // 6b. Reducing Room 103 (2 occupied, 1 vacant) to Single (1 bed) MUST fail!
  await assert.rejects(
    () => svc.updatePgRoomAndSyncBeds(r103.room.id, { sharingType: 'Single' }),
    /Cannot reduce Room 103 capacity/
  );

  // 6c. Reducing Room 103 (2 occupied, 1 vacant) to Double (2 beds) succeeds by removing ONLY the vacant bed!
  const downRes = await svc.updatePgRoomAndSyncBeds(r103.room.id, { sharingType: 'Double' });
  assert.equal(downRes.removedBeds, 1);
  const remaining103 = svc.state.pgBeds.filter(b => b.roomId === r103.room.id);
  assert.equal(remaining103.length, 2);
  assert.ok(remaining103.every(b => b.status === 'occupied'));
  console.log('PASS [P2-5]: Safe sharing type upgrades and downgrades verified.');

  // 7. Add bed, duplicate bed validation, edit vacant bed (vacant <-> inactive), remove vacant bed
  const addedBed = await svc.addPgBed({ roomId: r101.room.id, bedNumber: 'Bed 2', monthlyRent: 7500, status: 'vacant' });
  assert.equal(addedBed.bedNumber, 'Bed 2');
  assert.equal(svc.state.pgRooms.find(r => r.id === r101.room.id).sharingType, 'Double');

  await assert.rejects(
    () => svc.addPgBed({ roomId: r101.room.id, bedNumber: 'bed 2', monthlyRent: 7500 }),
    /already exists/
  );

  const inactiveBed = await svc.updatePgBed(addedBed.id, { status: 'inactive', monthlyRent: 7200 });
  assert.equal(inactiveBed.status, 'inactive');

  await svc.deletePgBed(addedBed.id);
  assert.equal(svc.state.pgRooms.find(r => r.id === r101.room.id).sharingType, 'Single');
  console.log('PASS [P2-6]: Individual bed add, duplicate check, inactive toggle, and vacant removal verified.');

  // 8. Delete empty room safely
  await svc.deletePgRoom(r104.room.id);
  assert.equal(svc.state.pgRooms.some(r => r.id === r104.room.id), false);
  assert.equal(svc.state.pgBeds.some(b => b.roomId === r104.room.id), false);
  console.log('PASS [P2-7]: Empty room deletion removed room and all its vacant beds.');

  // 9. Dashboard synchronization & Multiple PG isolation
  const statsA = svc.computePgDashboardStats(pgA.id);
  const distA = svc.computeSharingDistribution(pgA.id);
  // pgA now has: r101 (Single, 1 vacant), r102 (Triple, 3 vacant), r103 (Double, 2 occupied) => 3 rooms, 6 beds, 2 occupied, 4 vacant
  assert.equal(statsA.totalRooms, 3);
  assert.equal(statsA.totalBeds, 6);
  assert.equal(statsA.occupiedBeds, 2);
  assert.equal(statsA.vacantBeds, 4);
  assert.equal(distA.Single, 1);
  assert.equal(distA.Double, 1);
  assert.equal(distA.Triple, 1);
  assert.equal(distA.Custom, 0);

  const statsB = svc.computePgDashboardStats(pgB.id);
  assert.equal(statsB.totalRooms, 1);
  assert.equal(statsB.totalBeds, 2);
  console.log('PASS [P2-8]: Dashboard stats, sharing distribution, and Multi-PG isolation verified.');

  console.log('\nALL PG PHASE 2 ROOM & BED TESTS PASSED!');
})();
