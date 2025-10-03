import { User } from '@/hooks/use-auth';

export const canViewModerationDashboard = (user: User): boolean => {
  if (user.isOwner || user.isSuperUser || user.isModerator) return true;
  return false;
};

export const canViewStaffDashboard = (user: User): boolean => {
  if (user.isOwner || user.isSuperUser || user.isStaff) return true;
  return false;
};
