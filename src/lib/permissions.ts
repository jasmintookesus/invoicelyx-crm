/**
 * Permissions utility
 * Centralized permission checking for roles
 */

type Role = 'owner' | 'manager' | 'accountant' | 'sales' | 'support'

type Permission = 
  | 'view_clients'
  | 'create_clients'
  | 'edit_clients'
  | 'delete_clients'
  | 'view_invoices'
  | 'create_invoices'
  | 'edit_invoices'
  | 'delete_invoices'
  | 'view_payments'
  | 'create_payments'
  | 'edit_payments'
  | 'delete_payments'
  | 'view_projects'
  | 'create_projects'
  | 'edit_projects'
  | 'delete_projects'
  | 'view_reports'
  | 'export_reports'
  | 'manage_team'
  | 'manage_settings'

const rolePermissions: Record<Role, Permission[]> = {
  owner: [
    'view_clients', 'create_clients', 'edit_clients', 'delete_clients',
    'view_invoices', 'create_invoices', 'edit_invoices', 'delete_invoices',
    'view_payments', 'create_payments', 'edit_payments', 'delete_payments',
    'view_projects', 'create_projects', 'edit_projects', 'delete_projects',
    'view_reports', 'export_reports',
    'manage_team', 'manage_settings',
  ],
  manager: [
    'view_clients', 'create_clients', 'edit_clients',
    'view_invoices', 'create_invoices', 'edit_invoices',
    'view_payments', 'create_payments',
    'view_projects', 'create_projects', 'edit_projects',
    'view_reports',
    'manage_team',
  ],
  accountant: [
    'view_clients',
    'view_invoices', 'create_invoices', 'edit_invoices',
    'view_payments', 'create_payments', 'edit_payments',
    'view_projects',
    'view_reports', 'export_reports',
  ],
  sales: [
    'view_clients', 'create_clients', 'edit_clients',
    'view_invoices', 'create_invoices',
    'view_payments',
    'view_projects',
  ],
  support: [
    'view_clients',
    'view_invoices',
    'view_projects',
  ],
}

export function hasPermission(role: Role, permission: Permission): boolean {
  return rolePermissions[role]?.includes(permission) ?? false
}

export function getPermissions(role: Role): Permission[] {
  return rolePermissions[role] ?? []
}
