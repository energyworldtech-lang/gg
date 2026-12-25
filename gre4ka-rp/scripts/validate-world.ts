import { validateGre4kaWorld } from '../src/shared/worldValidator';

const report = validateGre4kaWorld();
const { summary, issues } = report;

console.log('=== GRE4KA RP — ПРОВЕРКА ЦЕЛОСТНОСТИ ИГРОВОГО МИРА ===');
console.log(`Здания: ${summary.buildingsTotal} (готовых интерьеров: ${summary.interiorsComplete})`);
console.log(`NPC: ${summary.npcsTotal} (внутри зданий без коллизий: ${summary.npcsAnchored})`);
console.log(`Коллайдеры (улица / интерьеры): ${summary.collidersExterior} / ${summary.collidersInterior}`);
console.log(`Разрушаемых объектов: ${summary.destructibleProps}`);
console.log(`Ошибок: ${summary.errors}, предупреждений: ${summary.warnings}`);

if (issues.length > 0) {
  console.log('\n--- ОБНАРУЖЕННЫЕ ПРОБЛЕМЫ ---');
  for (const it of issues) {
    console.log(`[${it.severity.toUpperCase()}] ${it.code} | ${it.objectId} | ${it.buildingName} | ${it.coords} — ${it.message}`);
  }
}

if (!summary.passed) {
  process.exit(1);
}
console.log('\nПРОВЕРКА ПРОЙДЕНА: мир целостен!');
