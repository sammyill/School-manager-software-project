import type { InstitutionRoleKey, PlatformRoleKey } from '../db/schema';

export const FIXTURE_UUID_PREFIX = '00000000-0000-4000-8f00-';
export const FIXTURE_BATCH_ID = 'dev-identity-pilot-v1';
export const FIXTURE_BATCH_VERSION = '1.0.0';

export function hasReservedFixtureUuid(id: string): boolean {
  return id.toLowerCase().startsWith(FIXTURE_UUID_PREFIX);
}

export interface FixtureInstitutionDef {
  id: string;
  slug: string;
  name: string;
}

export interface FixtureAccountDef {
  id: string;
  email: string;
  displayName: string;
  platformRoles: readonly PlatformRoleKey[];
  memberships: readonly {
    id: string;
    institutionId: string;
    localAlias: string | null;
    roles: readonly {
      assignmentId: string;
      roleKey: InstitutionRoleKey;
    }[];
  }[];
  platformRoleAssignmentIds: readonly {
    assignmentId: string;
    roleKey: PlatformRoleKey;
  }[];
}

export const FIXTURE_INSTITUTIONS: readonly FixtureInstitutionDef[] = [
  {
    id: `${FIXTURE_UUID_PREFIX}000000000001`,
    slug: 'its-smart-academy',
    name: 'ITS Smart Academy',
  },
  {
    id: `${FIXTURE_UUID_PREFIX}000000000002`,
    slug: 'its-turismo-marche',
    name: 'ITS Turismo Marche',
  },
];

export const FIXTURE_ACCOUNTS: readonly FixtureAccountDef[] = [
  {
    id: `${FIXTURE_UUID_PREFIX}000000000101`,
    email: 'sysadmin@dev.schoolmanager.local',
    displayName: 'System Administrator (Dev)',
    platformRoles: ['system_admin'],
    platformRoleAssignmentIds: [
      {
        assignmentId: `${FIXTURE_UUID_PREFIX}000000000301`,
        roleKey: 'system_admin',
      },
    ],
    memberships: [],
  },
  {
    id: `${FIXTURE_UUID_PREFIX}000000000102`,
    email: 'admin.smart@dev.schoolmanager.local',
    displayName: 'Elena Conti',
    platformRoles: [],
    platformRoleAssignmentIds: [],
    memberships: [
      {
        id: `${FIXTURE_UUID_PREFIX}000000000201`,
        institutionId: FIXTURE_INSTITUTIONS[0]!.id,
        localAlias: 'E. Conti (Smart Admin)',
        roles: [
          {
            assignmentId: `${FIXTURE_UUID_PREFIX}000000000401`,
            roleKey: 'institution_admin',
          },
        ],
      },
    ],
  },
  {
    id: `${FIXTURE_UUID_PREFIX}000000000103`,
    email: 'admin.turismo@dev.schoolmanager.local',
    displayName: 'Davide Marchetti',
    platformRoles: [],
    platformRoleAssignmentIds: [],
    memberships: [
      {
        id: `${FIXTURE_UUID_PREFIX}000000000202`,
        institutionId: FIXTURE_INSTITUTIONS[1]!.id,
        localAlias: 'D. Marchetti (Turismo Admin)',
        roles: [
          {
            assignmentId: `${FIXTURE_UUID_PREFIX}000000000402`,
            roleKey: 'institution_admin',
          },
        ],
      },
    ],
  },
  {
    id: `${FIXTURE_UUID_PREFIX}000000000104`,
    email: 'multi.member@dev.schoolmanager.local',
    displayName: 'Marco Rossi',
    platformRoles: [],
    platformRoleAssignmentIds: [],
    memberships: [
      {
        id: `${FIXTURE_UUID_PREFIX}000000000203`,
        institutionId: FIXTURE_INSTITUTIONS[0]!.id,
        localAlias: 'Prof. Rossi',
        roles: [
          {
            assignmentId: `${FIXTURE_UUID_PREFIX}000000000403`,
            roleKey: 'teacher',
          },
        ],
      },
      {
        id: `${FIXTURE_UUID_PREFIX}000000000204`,
        institutionId: FIXTURE_INSTITUTIONS[1]!.id,
        localAlias: 'M. Rossi (Studente)',
        roles: [
          {
            assignmentId: `${FIXTURE_UUID_PREFIX}000000000404`,
            roleKey: 'student',
          },
        ],
      },
    ],
  },
  {
    id: `${FIXTURE_UUID_PREFIX}000000000105`,
    email: 'student.smart@dev.schoolmanager.local',
    displayName: 'Luca Bianchi',
    platformRoles: [],
    platformRoleAssignmentIds: [],
    memberships: [
      {
        id: `${FIXTURE_UUID_PREFIX}000000000205`,
        institutionId: FIXTURE_INSTITUTIONS[0]!.id,
        localAlias: 'L. Bianchi',
        roles: [
          {
            assignmentId: `${FIXTURE_UUID_PREFIX}000000000405`,
            roleKey: 'student',
          },
        ],
      },
    ],
  },
  {
    id: `${FIXTURE_UUID_PREFIX}000000000106`,
    email: 'student.turismo@dev.schoolmanager.local',
    displayName: 'Giulia Verdi',
    platformRoles: [],
    platformRoleAssignmentIds: [],
    memberships: [
      {
        id: `${FIXTURE_UUID_PREFIX}000000000206`,
        institutionId: FIXTURE_INSTITUTIONS[1]!.id,
        localAlias: 'G. Verdi',
        roles: [
          {
            assignmentId: `${FIXTURE_UUID_PREFIX}000000000406`,
            roleKey: 'student',
          },
        ],
      },
    ],
  },
];
