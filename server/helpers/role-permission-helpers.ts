import { User } from 'server/express';

import { OWNERS, ROLES, RoleType } from './constants';

export function isOwner(email: string): boolean {
  return OWNERS.includes(email);
}

export function getRoleFromUser(user: User): RoleType {
  return OWNERS.includes(user.email)
    ? ROLES.OWNER
    : user.isSuperUser
      ? ROLES.SUPER_USER
      : user.isModerator
        ? ROLES.MODERATOR
        : user.isStaff
          ? ROLES.STAFF
          : ROLES.USER;
}

export function canViewPost(
  postStatus: string,
  postUserId: number,
  user: User | null,
): boolean {
  if (!user) return postStatus === 'active' || postStatus === 'expired';

  const isPostOwner = user.id === postUserId;
  const isStaff =
    user.isStaff || user.isModerator || user.isSuperUser || user.isOwner;

  switch (postStatus) {
    case 'poster-review':
      return isPostOwner;
    case 'staff-review':
      return isStaff;
    case 'active':
    case 'expired':
      return true;
    case 'archived':
      return isStaff;
    default:
      return false;
  }
}

export function canEditPost(
  postStatus: string,
  postUserId: number,
  user: User | null,
): boolean {
  if (!user) return false;

  const isPostOwner = user.id === postUserId;
  const isStaff =
    user.isStaff || user.isModerator || user.isSuperUser || user.isOwner;

  switch (postStatus) {
    case 'poster-review':
      return isPostOwner;
    case 'active':
      return isPostOwner || isStaff;
    case 'staff-review':
      return isStaff;
    case 'archived':
      return isStaff;
    default:
      return false;
  }
}
