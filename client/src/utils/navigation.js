import {
  LayoutDashboard,
  Package,
  Truck,
  ClipboardList,
  MapPin,
  BarChart3,
  ShieldCheck,
  AlertTriangle,
  Users,
  Settings,
} from 'lucide-react';

export const ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  DRIVER: 'driver',
};

export const ROLE_LABELS = {
  admin: 'Administrator',
  manager: 'Delivery Manager',
  driver: 'Driver',
};

export const getDefaultDashboardPath = (role) => {
  if (role === ROLES.DRIVER) {
    return '/driver';
  }
  return '/';
};

export const NAVIGATION_SECTIONS = [
  {
    label: 'Operations',
    items: [
      {
        name: 'Dashboard',
        path: '/',
        icon: LayoutDashboard,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER],
        description: 'Live last-mile dispatch overview and fleet KPIs',
      },
      {
        name: 'Driver Workspace',
        path: '/driver',
        icon: LayoutDashboard,
        allowedRoles: [ROLES.DRIVER],
        description: 'Your active shift summary and assigned delivery queue',
      },
      {
        name: 'Deliveries',
        path: '/deliveries',
        icon: Package,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.DRIVER],
        description: 'Manage shipments, manifests, and parcel lifecycles',
      },
      {
        name: 'Drivers',
        path: '/drivers',
        icon: Truck,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER],
        description: 'Fleet roster, vehicle capacity, and shift availability',
      },
      {
        name: 'Assignments',
        path: '/assignments',
        icon: ClipboardList,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.DRIVER],
        description: 'Route dispatch allocation and driver workload balancing',
      },
      {
        name: 'Delivery Tracking',
        path: '/tracking',
        icon: MapPin,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.DRIVER],
        description: 'Live route telemetry, geofences, and ETA updates',
      },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      {
        name: 'Analytics & Reports',
        path: '/analytics',
        icon: BarChart3,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER],
        description: 'SLA compliance, carrier performance, and cost metrics',
      },
      {
        name: 'Smart Delivery Readiness',
        path: '/readiness',
        icon: ShieldCheck,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER],
        description: 'Pre-dispatch address, weather, and slot readiness scoring',
      },
      {
        name: 'Failed Delivery Intelligence',
        path: '/failed-intelligence',
        icon: AlertTriangle,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER],
        description: 'Root-cause diagnostics and reattempt optimization',
      },
    ],
  },
  {
    label: 'Administration',
    items: [
      {
        name: 'User Management',
        path: '/users',
        icon: Users,
        allowedRoles: [ROLES.ADMIN],
        description: 'Role-based access for admins, hub managers, and drivers',
      },
      {
        name: 'Settings',
        path: '/settings',
        icon: Settings,
        allowedRoles: [ROLES.ADMIN],
        description: 'Hub preferences, SLA thresholds, and API configuration',
      },
    ],
  },
];

export const ALL_NAV_ITEMS = NAVIGATION_SECTIONS.flatMap((section) =>
  section.items.map((item) => ({ ...item, section: section.label }))
);

export const getNavigationSectionsForRole = (role) => {
  if (!role) return [];
  return NAVIGATION_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => item.allowedRoles.includes(role)),
  })).filter((section) => section.items.length > 0);
};
