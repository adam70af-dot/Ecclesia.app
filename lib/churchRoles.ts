export const managerRoles = ["admin", "church_admin", "leader", "media_leader"] as const;
export const adminRoles = ["admin", "church_admin"] as const;
export const mediaRoles = ["admin", "church_admin", "media_leader"] as const;

export type ManagerRole = (typeof managerRoles)[number];

export function isManagerRole(role: string): role is ManagerRole {
  return managerRoles.some((value) => value === role);
}

export function isAdminRole(role: string): boolean {
  return adminRoles.some((value) => value === role);
}
