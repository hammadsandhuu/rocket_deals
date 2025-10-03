import { User } from 'server/express';

import { getRoleFromUser } from '../role-permission-helpers';

describe('getRoleFromUser', () => {
  beforeEach(() => {
    vi.mock('../constants', () => ({
      OWNERS: ['owner@example.com'],
      ROLES: {
        OWNER: 'Owner',
        SUPER_USER: 'SuperUser',
        MODERATOR: 'Moderator',
        STAFF: 'Staff',
        USER: 'User',
      },
    }));
  });

  it('should return OWNER role for users in OWNERS list', () => {
    const user = { email: 'owner@example.com' } as User;
    expect(getRoleFromUser(user)).toBe('Owner');
  });

  it('should return SUPER_USER role for super users', () => {
    const user = { email: 'super@example.com', isSuperUser: true } as User;
    expect(getRoleFromUser(user)).toBe('SuperUser');
  });

  it('should return MODERATOR role for moderators', () => {
    const user = { email: 'mod@example.com', isModerator: true } as User;
    expect(getRoleFromUser(user)).toBe('Moderator');
  });

  it('should return STAFF role for staff members', () => {
    const user = { email: 'staff@example.com', isStaff: true } as User;
    expect(getRoleFromUser(user)).toBe('Staff');
  });

  it('should return USER role for regular users', () => {
    const user = { email: 'user@example.com' } as User;
    expect(getRoleFromUser(user)).toBe('User');
  });
});
