/**
 * roles.js - Centralized Role Configuration for Prabhat Creations GMS (Engine 1: Web Interface)
 * 
 * As specified in Phase 1:
 * "The role list should live in one place in the code (a simple list or map of role name,
 * description and allowed actions), and the role cards should be generated from it. That
 * way, when a role is added or renamed, it changes in one spot, and later the same list
 * powers the role-based access check from our E1 design."
 */

export const ROLES = [
  {
    id: "admin",
    name: "Admin",
    badge: "System Administration",
    description: "Manages users, roles and system settings",
    allowedActions: [
      "Manage user accounts & authentication",
      "Assign and update user roles",
      "Configure system parameters & audit logs",
      "Database maintenance overview"
    ],
    defaultEmail: "admin@prabhatcreations.com",
    tagline: "E1 Access Control & System Oversight",
    iconType: "shield"
  },
  {
    id: "general-manager",
    name: "General Manager",
    badge: "Production Strategy",
    description: "Creates production plans and batches, sets priorities, views schedules",
    allowedActions: [
      "Create master production plans",
      "Initialize batch allocations",
      "Define order priorities for E3 scheduler",
      "Review factory-wide completion timelines"
    ],
    defaultEmail: "gm@prabhatcreations.com",
    tagline: "E3 Scheduling & Resource Planning",
    iconType: "chart"
  },
  {
    id: "production-supervisor",
    name: "Production Supervisor",
    badge: "Floor Operations",
    description: "Updates stage status on the floor (Cutting, Stitching, Finishing, Packing)",
    allowedActions: [
      "Monitor active batches across stages",
      "Trigger 'advanceStage' transitions (E4)",
      "Verify stage prerequisites on shop floor",
      "Log shift throughput and operator tasks"
    ],
    defaultEmail: "supervisor@prabhatcreations.com",
    tagline: "E4 Stage Control (Cutting -> Stitching -> Finishing -> Packing)",
    iconType: "cogs"
  },
  {
    id: "quality-inspector",
    name: "Quality Inspector",
    badge: "Quality Assurance",
    description: "Records inspection results against a batch",
    allowedActions: [
      "Inspect finished & in-progress batches",
      "Record passed, rejected, and reworked quantities",
      "Enforce zero negative counts and batch limit constraints",
      "Submit batch inspection certificates"
    ],
    defaultEmail: "qc@prabhatcreations.com",
    tagline: "Batch Inspection & Defect Tracking",
    iconType: "check"
  },
  {
    id: "sales-manager",
    name: "Sales Manager",
    badge: "Supply & Inventory",
    description: "Manages material stock and responds to replenishment requests",
    allowedActions: [
      "Track raw fabric, thread & trim stock levels",
      "Fulfill material replenishment requests from E3",
      "Process new customer sales orders",
      "Coordinate delivery dates and order due-times"
    ],
    defaultEmail: "sales@prabhatcreations.com",
    tagline: "E3 Material Availability & Stock Check",
    iconType: "box"
  }
];

/**
 * Helper to retrieve a role by its slug/ID
 */
export function getRoleById(roleId) {
  if (!roleId) return null;
  const normalized = roleId.toLowerCase().trim();
  return ROLES.find(r => r.id === normalized || r.name.toLowerCase() === normalized) || null;
}
