import type { Group, User } from '../types';

/** Official organization departments available for user assignment and filtering. */
export const DEPARTMENTS = [
  'Java Development',
  'Python Development',
  'Digital marketing',
  'AI/ML',
  'Cloud computing',
] as const;

/** Returns standard departments, appending a non-standard current value if present. */
export const getDepartmentOptions = (currentDepartment?: string): string[] =>
  currentDepartment && !DEPARTMENTS.includes(currentDepartment as (typeof DEPARTMENTS)[number])
    ? [...DEPARTMENTS, currentDepartment]
    : [...DEPARTMENTS];

/** Returns 'All' followed by standard departments and any additional user departments. */
export const getDepartmentFilterList = (users: User[]): string[] => [
  'All',
  ...Array.from(new Set([...DEPARTMENTS, ...users.map((u) => u.department).filter(Boolean)])),
];

/** Maps user presence status to its Tailwind indicator background color class. */
export const getPresenceColor = (presence: string): string => {
  switch (presence) {
    case 'online':
      return 'bg-[#226144]';
    case 'busy':
      return 'bg-amber-600';
    case 'away':
      return 'bg-stone-400';
    default:
      return 'bg-stone-300';
  }
};

/** Resolves the other participant in a direct message group, if available. */
export const getDmPartner = (
  group: Group,
  currentUserId: string,
  users: User[]
): User | null => {
  if (group.type !== 'direct') return null;
  const partnerId =
    group.directUserIds?.find((id) => id !== currentUserId) ||
    group.memberIds.find((id) => id !== currentUserId) ||
    group.memberIds[0];
  return partnerId ? users.find((u) => u.id === partnerId) || null : null;
};

/** Returns a new array of groups sorted with most recently active groups first. */
export const sortGroupsByRecent = <T extends Group>(
  groups: T[],
  getLastActivityMs: (group: Group) => number
): T[] => [...groups].sort((a, b) => getLastActivityMs(b) - getLastActivityMs(a));
