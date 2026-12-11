import {
  FIXTURE_ACCOUNTS,
  FIXTURE_INSTITUTIONS,
  hasReservedFixtureUuid,
} from '../../src/fixtures/fixture-definitions';
import {
  resolveInstitutionPermissions,
  resolvePlatformPermissions,
} from '../../src/rbac/catalog';

describe('RBAC catalog and fixture definitions', () => {
  it('grants organization.membership.read_self to all institution roles and keeps platform permissions separate', () => {
    for (const role of ['institution_admin', 'teacher', 'student'] as const) {
      const perms = resolveInstitutionPermissions([role]);
      expect(perms).toContain('organization.membership.read_self');
      expect(perms.some((p) => p.startsWith('platform.'))).toBe(false);
    }

    const platformPerms = resolvePlatformPermissions(['system_admin']);
    expect(platformPerms).toContain('platform.admin.access');
    expect(platformPerms).not.toContain('organization.membership.read_self');
  });

  it('defines two target ITS institutions and six accounts using reserved fixture UUIDs', () => {
    expect(FIXTURE_INSTITUTIONS.map((i) => i.name)).toEqual([
      'ITS Smart Academy',
      'ITS Turismo Marche',
    ]);
    expect(FIXTURE_ACCOUNTS).toHaveLength(6);

    for (const inst of FIXTURE_INSTITUTIONS) {
      expect(hasReservedFixtureUuid(inst.id)).toBe(true);
    }
    for (const acc of FIXTURE_ACCOUNTS) {
      expect(hasReservedFixtureUuid(acc.id)).toBe(true);
    }

    const sysAdmin = FIXTURE_ACCOUNTS.find((a) =>
      a.platformRoles.includes('system_admin'),
    );
    expect(sysAdmin).toBeDefined();
    expect(sysAdmin?.memberships).toHaveLength(0);

    const multi = FIXTURE_ACCOUNTS.find((a) => a.memberships.length === 2);
    expect(multi).toBeDefined();
    expect(multi?.memberships[0]?.roles.map((r) => r.roleKey)).toEqual([
      'teacher',
    ]);
    expect(multi?.memberships[1]?.roles.map((r) => r.roleKey)).toEqual([
      'student',
    ]);
  });
});
