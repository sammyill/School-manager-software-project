import { hashPassword, verifyPassword } from '../../src/auth/password';

describe('password hashing', () => {
  it('hashes with unique random salts and verifies matching passwords', async () => {
    const first = await hashPassword('school-dev-2026!');
    const second = await hashPassword('school-dev-2026!');

    expect(first).not.toBe(second);
    expect(first.startsWith('scrypt$')).toBe(true);
    await expect(verifyPassword('school-dev-2026!', first)).resolves.toBe(true);
    await expect(verifyPassword('wrong-password', first)).resolves.toBe(false);
  });

  it('rejects malformed hashes safely', async () => {
    await expect(verifyPassword('anything', 'invalid-format')).resolves.toBe(
      false,
    );
  });
});
