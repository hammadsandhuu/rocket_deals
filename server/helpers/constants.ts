export const OWNERS = ['atherqureshi07@gmail.com', 'ashar.qureshi@outlook.com'];

export const ROLES = {
  OWNER: 'Owner',
  SUPER_USER: 'SuperUser',
  STAFF: 'Staff',
  MODERATOR: 'Moderator',
  USER: 'User',
} as const;

export type RoleType = (typeof ROLES)[keyof typeof ROLES];
