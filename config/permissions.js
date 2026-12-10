/**
 * The permission catalogue: everything a role can be granted, and what the built-in roles get.
 *
 * A permission is "module.action" (e.g. "grn.create") or one of the extras. The built-in roles
 * are defined here so a permission added later reaches them without a data migration; a row in
 * `roles` with a built-in key overrides that role's permissions, and rows with a CUSTOM_ key are
 * roles the company made in Settings → Roles. The user's permissions travel in their access token.
 */

/** Modules in the role editor's matrix. "edit" also covers deleting, as the screens do. */
const MODULES = {
  quotation: { label: "Quotations", actions: ["view", "create", "edit", "approve"] },
  customer: { label: "Customers", actions: ["view", "create", "edit"] },
  purchaseOrder: { label: "Purchase orders", actions: ["view", "create", "edit"] },
  jobTicket: { label: "Job tickets", actions: ["view", "create", "edit"] },
  dispatch: { label: "Dispatch & invoices", actions: ["view", "create", "edit"] },
  supplier: { label: "Suppliers", actions: ["view", "create", "edit"] },
  item: { label: "Stock items", actions: ["view", "create", "edit"] },
  grn: { label: "Goods received (GRN)", actions: ["view", "create", "edit"] },
  mrn: { label: "Material requisitions", actions: ["view", "create", "edit"] },
  issueNote: { label: "Issue notes", actions: ["view", "create", "edit"] },
};

/** Permissions outside the matrix: one tick each. */
const EXTRAS = {
  "dashboard.view": "See the dashboard",
  "jobTicket.status": "Update job ticket status",
  "report.view": "Run reports",
  "data.export": "Download lists",
  "user.manage": "Add and change users",
  "settings.manage": "Change company settings",
  "role.manage": "Create and edit roles",
};

const ALL_PERMISSIONS = [
  ...Object.entries(MODULES).flatMap(([m, def]) => def.actions.map((a) => `${m}.${a}`)),
  ...Object.keys(EXTRAS),
];
const KNOWN = new Set(ALL_PERMISSIONS);

const BUILT_IN_LABELS = {
  SUPER_ADMIN: "Super Admin",
  DIRECTOR_GM: "Director/GM",
  MARKETING_EXECUTIVE_MANAGER: "Marketing Executive/Manager",
  ADMIN_OFFICER: "Admin Officer",
  PRODUCTION_MANAGER: "Production Manager",
  PRODUCTION_EXECUTIVE: "Production Executive",
  PROCUREMENT_MANAGER: "Procurement Manager",
  STORE_KEEPER: "Store Keeper",
  DISPATCH_DELIVERY_OFFICER: "Dispatch/Delivery Officer",
  FINANCE_MANAGER_ACCOUNTANT: "Finance Manager/Accountant",
};
const BUILT_IN_ROLES = Object.keys(BUILT_IN_LABELS);

/** Super Admin always has everything, so nobody can be locked out. */
const LOCKED_ROLE = "SUPER_ADMIN";

const views = Object.keys(MODULES).map((m) => `${m}.view`);

/** The access each role had before roles became editable. */
const BUILT_IN_PERMISSIONS = {
  SUPER_ADMIN: ALL_PERMISSIONS,
  DIRECTOR_GM: [
    ...views, "dashboard.view", "report.view", "data.export", "quotation.approve",
    "mrn.create", "mrn.edit", "user.manage", "settings.manage", "role.manage",
  ],
  MARKETING_EXECUTIVE_MANAGER: [
    "quotation.view", "purchaseOrder.view", "jobTicket.view", "dispatch.view", "report.view", "data.export",
  ],
  ADMIN_OFFICER: [
    "customer.view", "customer.create", "quotation.view", "quotation.create", "purchaseOrder.view", "purchaseOrder.create",
    "jobTicket.view", "jobTicket.create", "dispatch.view", "dispatch.create", "report.view", "data.export", "settings.manage",
  ],
  PRODUCTION_MANAGER: ["jobTicket.view", "jobTicket.status", "dispatch.view", "dispatch.create", "report.view", "data.export"],
  PRODUCTION_EXECUTIVE: ["jobTicket.view"],
  PROCUREMENT_MANAGER: [
    "supplier.view", "supplier.create", "mrn.view", "mrn.create", "mrn.edit", "purchaseOrder.view", "purchaseOrder.create",
    "grn.view", "grn.create", "item.view", "item.create", "report.view", "data.export",
  ],
  STORE_KEEPER: ["item.view", "issueNote.view", "issueNote.create", "report.view", "data.export"],
  DISPATCH_DELIVERY_OFFICER: ["dispatch.view", "dispatch.create", "jobTicket.view"],
  FINANCE_MANAGER_ACCOUNTANT: ["dashboard.view", "report.view", "purchaseOrder.view", "jobTicket.view", "data.export"],
};

/** Known permissions only, in catalogue order; any action on a module brings its "view" along. */
function normalizePermissions(input) {
  const set = new Set((Array.isArray(input) ? input : []).filter((p) => KNOWN.has(p)));
  for (const p of [...set]) {
    const [m, a] = p.split(".");
    if (MODULES[m] && a !== "view") set.add(`${m}.view`);
  }
  return ALL_PERMISSIONS.filter((p) => set.has(p));
}

/** Role keys are stored upper-case; older rows may differ in case or spacing. */
const roleKey = (role) => String(role ?? "").toUpperCase().trim();

const isBuiltIn = (key) => BUILT_IN_ROLES.includes(key);

/** Whether someone holding `actor` may grant every one of `perms`. */
const covers = (actor, perms) => {
  const have = new Set(actor);
  return perms.every((p) => have.has(p));
};

module.exports = {
  MODULES, EXTRAS, ALL_PERMISSIONS, BUILT_IN_LABELS, BUILT_IN_ROLES, BUILT_IN_PERMISSIONS, LOCKED_ROLE,
  normalizePermissions, roleKey, isBuiltIn, covers,
};
