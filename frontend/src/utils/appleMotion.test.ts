import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APPLE_SPRING_DEFAULT,
  APPLE_SPRING_SHEET,
  projectMomentum,
  rubberbandOffset,
  shouldDismissSheet,
} from './appleMotion';

test('Apple spring presets use critically damped default and subtle sheet bounce', () => {
  assert.equal(APPLE_SPRING_DEFAULT.type, 'spring');
  assert.equal(APPLE_SPRING_DEFAULT.bounce, 0);
  assert.equal(APPLE_SPRING_SHEET.type, 'spring');
  assert.ok(APPLE_SPRING_SHEET.bounce > 0 && APPLE_SPRING_SHEET.bounce <= 0.2);
});

test('projectMomentum projects positive distance for downward flick velocity', () => {
  const dist = projectMomentum(1200, 0.996);
  assert.ok(dist > 250);
  assert.equal(projectMomentum(0), 0);
});

test('rubberbandOffset resists progressively beyond bounds', () => {
  const smallPull = rubberbandOffset(-40, 320, 0.55);
  const largePull = rubberbandOffset(-400, 320, 0.55);
  assert.ok(smallPull < 0 && Math.abs(smallPull) < 40);
  assert.ok(largePull < smallPull);
  // Progressive resistance stays bounded well below dimension
  assert.ok(Math.abs(largePull) < 320);
});

test('shouldDismissSheet uses projected endpoint rather than release position alone', () => {
  // Small drag distance (45px) with a fast downward flick should dismiss
  assert.equal(shouldDismissSheet(45, 900, 140), true);
  // Small drag distance without velocity should snap back
  assert.equal(shouldDismissSheet(45, 0, 140), false);
  // Dragging past threshold slowly should dismiss
  assert.equal(shouldDismissSheet(160, 0, 140), true);
});
