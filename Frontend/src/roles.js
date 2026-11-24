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
    icon: "🛡️",
    description: "Manages users, roles, system settings, and factory-wide operational oversight",
    allowedActions: [
      "Manage user accounts & authentication",
      "Assign and update workforce roles",
      "Factory-wide supervision & supplier directory",
      "Database & catalog oversight"
    ],
    defaultEmail: "admin@prabhatcreations.com",
    tagline: "Access Governance & Factory Oversight",
    iconType: "shield"
  },
  {
    id: "general-manager",
    name: "General Manager",
    badge: "Production Strategy",
    icon: "👔",
    description: "Creates production plans, verifies raw material orders, and manages supplier pipelines",
    allowedActions: [
      "Create master production plans",
      "Procurement order verification & receipts",
      "Raw material inventory governance",
      "Review factory-wide completion timelines"
    ],
    defaultEmail: "gm@prabhatcreations.com",
    tagline: "Procurement, Inventory & Production Plans",
    iconType: "chart"
  },
  {
    id: "production-supervisor",
    name: "Production Supervisor",
    badge: "Floor Operations",
    icon: "⚙️",
    description: "Supervises line execution across Cutting, Stitching, Finishing, and Packing stages",
    allowedActions: [
      "Monitor active manufacturing batches",
      "Sequential stage transitions & validation",
      "Daily progress & output recording",
      "Workstation FIFO queues & dispatch"
    ],
    defaultEmail: "supervisor@prabhatcreations.com",
    tagline: "Shop Floor & Sequential Stage Control",
    iconType: "cogs"
  },
  {
    id: "quality-inspector",
    name: "Quality Inspector",
    badge: "Quality Assurance",
    icon: "🔍",
    description: "Inspects completed pieces, verifies quality compliance, and logs rework or defects",
    allowedActions: [
      "Inspect finished & in-progress batches",
      "Record passed, rejected, and reworked quantities",
      "Enforce zero-defect thresholds & reconciliation",
      "Issue final batch inspection clearance"
    ],
    defaultEmail: "qc@prabhatcreations.com",
    tagline: "Batch Inspection & Quality Certifications",
    iconType: "check"
  },
  {
    id: "sales-manager",
    name: "Sales Manager",
    badge: "Supply & Inventory",
    icon: "📦",
    description: "Tracks finished garment stock availability and coordinates customer dispatches",
    allowedActions: [
      "Monitor available finished garment inventory",
      "Customer dispatch coordination & shipment manifests",
      "Delivery tracking & release signoff",
      "Customer order fulfillment status"
    ],
    defaultEmail: "sales@prabhatcreations.com",
    tagline: "Finished Stock & Customer Dispatches",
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
