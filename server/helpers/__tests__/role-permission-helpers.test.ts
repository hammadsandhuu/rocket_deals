import { canEditPost, canViewPost } from '../role-permission-helpers';

describe('Role Permission Helpers', () => {
  const postOwner = {
    id: 1,
    email: 'postowner@example.com',
    isStaff: false,
    isModerator: false,
    isSuperUser: false,
    isOwner: false,
  };
  const staff = {
    id: 2,
    email: 'staff@example.com',
    isStaff: true,
    isModerator: false,
    isSuperUser: false,
    isOwner: false,
  };
  const moderator = {
    id: 3,
    email: 'moderator@example.com',
    isStaff: false,
    isModerator: true,
    isSuperUser: false,
    isOwner: false,
  };
  const superUser = {
    id: 4,
    email: 'superuser@example.com',
    isStaff: false,
    isModerator: false,
    isSuperUser: true,
    isOwner: false,
  };

  const isOwner = {
    id: 5,
    email: 'owner@example.com',
    isStaff: false,
    isModerator: false,
    isSuperUser: true,
    isOwner: true,
  };

  const guest = null;

  test('canViewPost', () => {
    expect(canViewPost('poster-review', 1, postOwner)).toBe(true);
    expect(canViewPost('poster-review', 1, staff)).toBe(false);
    expect(canViewPost('staff-review', 1, staff)).toBe(true);
    expect(canViewPost('active', 1, guest)).toBe(true);
    expect(canViewPost('archived', 1, staff)).toBe(true);
    expect(canViewPost('archived', 1, postOwner)).toBe(false);
    expect(canViewPost('archived', 1, guest)).toBe(false);
  });

  test('canEditPost', () => {
    expect(canEditPost('staff-review', 1, postOwner)).toBe(false);
    expect(canEditPost('poster-review', 1, postOwner)).toBe(true);
    expect(canEditPost('poster-review', 1, staff)).toBe(false);
    expect(canEditPost('staff-review', 1, staff)).toBe(true);
    expect(canEditPost('archived', 1, superUser)).toBe(true);
    expect(canEditPost('archived', 1, moderator)).toBe(true);
    expect(canEditPost('archived', 1, isOwner)).toBe(true);
    expect(canEditPost('archived', 1, guest)).toBe(false);
  });
});
