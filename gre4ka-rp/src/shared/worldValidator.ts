import { BUILDING_DOORS, DESTRUCTIBLE_PROPS, FIXED_CAMERA_SPOTS } from './trafficAndNav';
import { FIXED_NPCS } from './worldData';
import { CollisionShape, WorldIntegrityIssue, WorldIntegrityReport } from './types';
import { EXTERIOR_BUILDINGS, EXTERIOR_COMPOUND_COLLIDERS, INTERIOR_LAYOUTS, pointHitsShape } from './worldLayout';

export function validateGre4kaWorld(): WorldIntegrityReport {
  const issues: WorldIntegrityIssue[] = [];
  let interiorsComplete = 0;
  let collidersInterior = 0;
  let npcsAnchored = 0;

  // 1. Validate every exterior building has a collider, a door, and a complete multi-room interior
  for (const b of EXTERIOR_BUILDINGS) {
    const hasShell = EXTERIOR_COMPOUND_COLLIDERS.some(
      (c) => c.buildingId === b.id && c.tag === 'building' && !c.passThrough,
    );
    if (!hasShell) {
      issues.push({
        severity: 'error',
        code: 'missing_collider',
        objectId: b.id,
        buildingName: b.name,
        coords: `(${b.x}, ${b.z})`,
        message: 'Отсутствует внешний хитбокс здания.',
      });
    }

    const door = BUILDING_DOORS.find((d) => d.id === b.interiorId);
    const layout = INTERIOR_LAYOUTS[b.interiorId];
    if (!door || !layout) {
      issues.push({
        severity: 'error',
        code: 'missing_interior',
        objectId: b.id,
        buildingName: b.name,
        coords: `(${b.x}, ${b.z})`,
        message: `Здание не имеет привязанного входа или интерьера (${b.interiorId}).`,
      });
      continue;
    }

    if (!layout.hasFloor || !layout.hasCeiling || layout.rooms.length < 2) {
      issues.push({
        severity: 'error',
        code: 'incomplete_interior',
        objectId: layout.id,
        buildingName: b.name,
        coords: `(${door.interiorOriginX}, ${door.interiorOriginZ})`,
        message: `Неполный интерьер: floor=${layout.hasFloor}, ceiling=${layout.hasCeiling}, комнат=${layout.rooms.length}.`,
      });
    } else {
      interiorsComplete++;
    }

    // Build interior collision shapes for passage/NPC checks
    const intShapes: CollisionShape[] = [
      ...layout.walls
        .filter((w) => !w.passThrough)
        .map<CollisionShape>((w) => ({
          id: w.id,
          kind: 'box',
          tag: 'wall',
          buildingId: b.id,
          cx: door.interiorOriginX + w.cx,
          cz: door.interiorOriginZ + w.cz,
          w: w.w,
          d: w.d,
          minY: 0,
          maxY: w.h ?? door.interiorH,
        })),
      ...layout.furniture
        .filter((f) => f.solid)
        .map<CollisionShape>((f) => ({
          id: f.id,
          kind: 'box',
          tag: 'furniture',
          buildingId: b.id,
          cx: door.interiorOriginX + f.x,
          cz: door.interiorOriginZ + f.z,
          w: f.w,
          d: f.d,
          minY: 0,
          maxY: f.h,
        })),
    ];
    collidersInterior += intShapes.length + 4; // +4 outer walls

    // 2. Check exterior exit spawn is NOT blocked by building shell or static colliders
    const exitBlocked = EXTERIOR_COMPOUND_COLLIDERS.find((c) =>
      pointHitsShape(c, door.exitSpawnX, door.exitSpawnZ, 0.14, 0.38),
    );
    if (exitBlocked) {
      issues.push({
        severity: 'error',
        code: 'door_unreachable',
        objectId: door.id,
        buildingName: b.name,
        coords: `(${door.exitSpawnX}, ${door.exitSpawnZ})`,
        message: `Точка выхода из здания пересекает коллайдер ${exitBlocked.id}.`,
      });
    }

    // 3. Check interior spawn is inside bounds & NOT blocked by walls/furniture
    const halfW = door.interiorW / 2 - 0.5;
    const halfD = door.interiorD / 2 - 0.5;
    if (
      Math.abs(door.enterSpawnX - door.interiorOriginX) > halfW ||
      Math.abs(door.enterSpawnZ - door.interiorOriginZ) > halfD
    ) {
      issues.push({
        severity: 'error',
        code: 'blocked_passage',
        objectId: door.id,
        buildingName: b.name,
        coords: `(${door.enterSpawnX}, ${door.enterSpawnZ})`,
        message: 'Точка входа в интерьер выходит за пределы помещения.',
      });
    }
    const enterBlocked = intShapes.find((s) =>
      pointHitsShape(s, door.enterSpawnX, door.enterSpawnZ, 0, 0.38),
    );
    if (enterBlocked) {
      issues.push({
        severity: 'error',
        code: 'blocked_passage',
        objectId: door.id,
        buildingName: b.name,
        coords: `(${door.enterSpawnX}, ${door.enterSpawnZ})`,
        message: `Точка входа в интерьер заблокирована объектом ${enterBlocked.id}.`,
      });
    }
  }

  // 4. Validate ALL FIXED_NPCS (no duplicates, anchored inside building, no wall/furniture overlap)
  const seenNpcIds = new Set<string>();
  for (const npc of FIXED_NPCS) {
    if (seenNpcIds.has(npc.id)) {
      issues.push({
        severity: 'error',
        code: 'duplicate_npc',
        objectId: npc.id,
        buildingName: npc.interiorId,
        coords: `(${npc.x}, ${npc.z})`,
        message: 'Обнаружен дубликат NPC ID.',
      });
      continue;
    }
    seenNpcIds.add(npc.id);

    const door = BUILDING_DOORS.find((d) => d.id === npc.interiorId);
    const layout = door ? INTERIOR_LAYOUTS[door.id] : undefined;
    if (!door || !layout) {
      issues.push({
        severity: 'error',
        code: 'npc_missing_anchor',
        objectId: npc.id,
        buildingName: npc.interiorId || '—',
        coords: `(${npc.x}, ${npc.z})`,
        message: `NPC ${npc.name} не привязан к существующему интерьеру здания.`,
      });
      continue;
    }

    // Verify local-to-world consistency
    const expectedX = door.interiorOriginX + npc.localX;
    const expectedZ = door.interiorOriginZ + npc.localZ;
    if (Math.hypot(npc.x - expectedX, npc.z - expectedZ) > 0.05) {
      issues.push({
        severity: 'error',
        code: 'npc_outside_building',
        objectId: npc.id,
        buildingName: door.name,
        coords: `(${npc.x}, ${npc.z})`,
        message: `Мировые координаты NPC не совпадают с локальной привязкой (${expectedX}, ${expectedZ}).`,
      });
    }

    // Verify NPC stands strictly inside building floor bounds
    const halfW = door.interiorW / 2 - 0.6;
    const halfD = door.interiorD / 2 - 0.6;
    if (Math.abs(npc.localX) > halfW || Math.abs(npc.localZ) > halfD) {
      issues.push({
        severity: 'error',
        code: 'npc_outside_building',
        objectId: npc.id,
        buildingName: door.name,
        coords: `local(${npc.localX}, ${npc.localZ})`,
        message: `NPC ${npc.name} находится за пределами стен здания ${door.name}.`,
      });
      continue;
    }

    // Verify NPC does not clip inside any solid interior wall or furniture
    const hit = [
      ...layout.walls
        .filter((w) => !w.passThrough)
        .map<CollisionShape>((w) => ({
          id: w.id,
          kind: 'box',
          tag: 'wall',
          cx: door.interiorOriginX + w.cx,
          cz: door.interiorOriginZ + w.cz,
          w: w.w,
          d: w.d,
          minY: 0,
          maxY: w.h ?? door.interiorH,
        })),
      ...layout.furniture
        .filter((f) => f.solid)
        .map<CollisionShape>((f) => ({
          id: f.id,
          kind: 'box',
          tag: 'furniture',
          cx: door.interiorOriginX + f.x,
          cz: door.interiorOriginZ + f.z,
          w: f.w,
          d: f.d,
          minY: 0,
          maxY: f.h,
        })),
    ].find((s) => pointHitsShape(s, npc.x, npc.z, 0, 0.34));

    if (hit) {
      issues.push({
        severity: 'error',
        code: 'npc_inside_collider',
        objectId: npc.id,
        buildingName: door.name,
        coords: `local(${npc.localX}, ${npc.localZ})`,
        message: `NPC ${npc.name} пересекает объект ${hit.id}.`,
      });
    } else {
      npcsAnchored++;
    }
  }

  // 5. Check destructible props do not overlap inside exterior building shells
  for (const prop of DESTRUCTIBLE_PROPS) {
    const insideBld = EXTERIOR_COMPOUND_COLLIDERS.find(
      (c) => c.tag === 'building' && pointHitsShape(c, prop.x, prop.z, 0.14, prop.radius * 0.6),
    );
    if (insideBld) {
      issues.push({
        severity: 'warning',
        code: 'prop_overlap',
        objectId: prop.id,
        buildingName: insideBld.buildingId || insideBld.id,
        coords: `(${prop.x}, ${prop.z})`,
        message: `Объект «${prop.label}» пересекает здание ${insideBld.id}.`,
      });
    }
  }

  // 6. Validate exactly 3 fixed speed camera spots, non-overlapping with buildings or each other
  if (FIXED_CAMERA_SPOTS.length !== 3) {
    issues.push({
      severity: 'error',
      code: 'camera_spot_count',
      objectId: 'FIXED_CAMERA_SPOTS',
      buildingName: 'ДПС',
      coords: `${FIXED_CAMERA_SPOTS.length} шт.`,
      message: `Ожидается ровно 3 стационарных поста камер ДПС, найдено ${FIXED_CAMERA_SPOTS.length}.`,
    });
  }
  for (let i = 0; i < FIXED_CAMERA_SPOTS.length; i++) {
    const spot = FIXED_CAMERA_SPOTS[i];
    const hitBld = EXTERIOR_COMPOUND_COLLIDERS.find(
      (c) => c.tag === 'building' && pointHitsShape(c, spot.x, spot.z, 0.14, 0.9),
    );
    if (hitBld) {
      issues.push({
        severity: 'error',
        code: 'camera_spot_overlap',
        objectId: spot.id,
        buildingName: hitBld.buildingId || hitBld.id,
        coords: `(${spot.x}, ${spot.z})`,
        message: `Пост камеры «${spot.name}» пересекает здание ${hitBld.id}.`,
      });
    }
    for (let j = i + 1; j < FIXED_CAMERA_SPOTS.length; j++) {
      const other = FIXED_CAMERA_SPOTS[j];
      if (Math.hypot(spot.x - other.x, spot.z - other.z) < 35) {
        issues.push({
          severity: 'error',
          code: 'camera_spot_too_close',
          objectId: spot.id,
          buildingName: other.id,
          coords: `(${spot.x}, ${spot.z})`,
          message: `Посты камер ${spot.id} и ${other.id} расположены слишком близко (<35 м).`,
        });
      }
    }
  }

  const errors = issues.filter((i) => i.severity === 'error').length;
  const warnings = issues.filter((i) => i.severity === 'warning').length;

  return {
    checkedAt: new Date().toISOString(),
    summary: {
      buildingsTotal: EXTERIOR_BUILDINGS.length,
      interiorsComplete,
      npcsTotal: FIXED_NPCS.length,
      npcsAnchored,
      collidersExterior: EXTERIOR_COMPOUND_COLLIDERS.length + BUILDING_DOORS.length,
      collidersInterior,
      destructibleProps: DESTRUCTIBLE_PROPS.length,
      errors,
      warnings,
      passed: errors === 0,
    },
    issues,
  };
}
