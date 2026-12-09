import { describe, it, expect } from 'vitest';
import { createCommandSpamGuard } from '../../../src/application/services/commandSpamGuard.js';

function setup() {
  let t = 1_000_000;
  const guard = createCommandSpamGuard({}, () => t);
  return { guard, advance: (ms) => { t += ms; } };
}

describe('commandSpamGuard', () => {
  it('allows 3 commands in 10s, blocks the 4th and notifies once', () => {
    const { guard } = setup();
    for (let i = 0; i < 3; i++) expect(guard.check(1).allowed).toBe(true);
    const fourth = guard.check(1);
    expect(fourth).toMatchObject({ allowed: false, notify: true, blockLabel: '3 minutes' });
    expect(guard.check(1)).toEqual({ allowed: false, notify: false });
  });

  it('treats the user as normal again after the block and escalates on repeat', () => {
    const { guard, advance } = setup();
    for (let i = 0; i < 4; i++) guard.check(1);
    advance(3 * 60 * 1000 + 1);
    for (let i = 0; i < 3; i++) expect(guard.check(1).allowed).toBe(true);
    expect(guard.check(1)).toMatchObject({ notify: true, blockLabel: '6 minutes' });
  });

  it('does not block slow users or affect other users', () => {
    const { guard, advance } = setup();
    for (let i = 0; i < 10; i++) { expect(guard.check(1).allowed).toBe(true); advance(5000); }
    for (let i = 0; i < 4; i++) guard.check(2);
    expect(guard.check(3).allowed).toBe(true);
  });
});
