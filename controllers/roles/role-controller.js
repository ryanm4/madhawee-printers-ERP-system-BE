const crypto = require("crypto");
const pool = require("../../sql-connection");
const {
  MODULES, EXTRAS, BUILT_IN_LABELS, BUILT_IN_ROLES, BUILT_IN_PERMISSIONS, LOCKED_ROLE,
  normalizePermissions, roleKey, isBuiltIn, covers,
} = require("../../config/permissions");

const db = pool.promise();
const NO_STRONGER = "A role can't grant more than your own role has.";

const parse = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return [];
  }
};

/**
 * The permissions a role grants: the company's saved version if there is one, else the standard
 * set. An unknown or empty role falls back to Production Executive, the least access.
 */
async function permissionsFor(role) {
  const key = roleKey(role);
  if (key === LOCKED_ROLE) return BUILT_IN_PERMISSIONS[LOCKED_ROLE];
  const [rows] = await db.query("SELECT permissions FROM roles WHERE role_key = ?", [key]);
  if (rows.length) return normalizePermissions(parse(rows[0].permissions));
  return BUILT_IN_PERMISSIONS[key] ?? BUILT_IN_PERMISSIONS.PRODUCTION_EXECUTIVE;
}
exports.permissionsFor = permissionsFor;

/** Guards a route: the caller's token must carry the permission. */
exports.requirePermission = (permission) => (req, res, next) => {
  if (roleKey(req.user?.user_role) === LOCKED_ROLE || req.user?.permissions?.includes(permission)) return next();
  res.status(403).json({ message: "You don't have access to this" });
};

/** What the caller may hand out: Super Admin everything, others their own token's permissions. */
const actorPermissions = (req) =>
  roleKey(req.user?.user_role) === LOCKED_ROLE ? BUILT_IN_PERMISSIONS[LOCKED_ROLE] : req.user?.permissions ?? [];

exports.catalog = (req, res) => {
  res.json({
    modules: Object.entries(MODULES).map(([key, def]) => ({ key, label: def.label, actions: def.actions })),
    extras: Object.entries(EXTRAS).map(([key, label]) => ({ key, label })),
  });
};

/** Built-in roles first (with the company's changes), then custom ones, each with how many users hold it. */
exports.list = async (req, res, next) => {
  try {
    const [[rows], [held]] = await Promise.all([
      db.query("SELECT * FROM roles ORDER BY name"),
      db.query("SELECT UPPER(TRIM(user_role)) AS role_key, COUNT(*) AS n FROM users GROUP BY UPPER(TRIM(user_role))"),
    ]);
    const count = (key) => Number(held.find((h) => h.role_key === key)?.n ?? 0);
    const saved = (key) => rows.find((r) => r.role_key === key);

    const builtIn = BUILT_IN_ROLES.map((key) => {
      const row = key === LOCKED_ROLE ? null : saved(key);
      return {
        id: key,
        builtIn: true,
        editable: key !== LOCKED_ROLE,
        customized: Boolean(row),
        name: BUILT_IN_LABELS[key],
        description: row?.description ?? null,
        permissions: row ? normalizePermissions(parse(row.permissions)) : BUILT_IN_PERMISSIONS[key],
        userCount: count(key),
      };
    });
    const custom = rows
      .filter((r) => !isBuiltIn(r.role_key))
      .map((r) => ({
        id: r.role_key,
        builtIn: false,
        editable: true,
        customized: false,
        name: r.name,
        description: r.description,
        permissions: normalizePermissions(parse(r.permissions)),
        userCount: count(r.role_key),
      }));
    res.json({ roles: [...builtIn, ...custom] });
  } catch (error) {
    next(error);
  }
};

function readInput(body) {
  return {
    name: String(body?.name ?? "").trim().slice(0, 60),
    description: String(body?.description ?? "").trim().slice(0, 300) || null,
    permissions: normalizePermissions(body?.permissions),
  };
}

async function nameTaken(name, exceptKey) {
  if (Object.values(BUILT_IN_LABELS).some((l) => l.toLowerCase() === name.toLowerCase())) return true;
  const [rows] = await db.query("SELECT role_key FROM roles WHERE LOWER(name) = LOWER(?) AND role_key <> ?", [name, exceptKey ?? ""]);
  return rows.some((r) => !isBuiltIn(r.role_key));
}

exports.create = async (req, res, next) => {
  try {
    const input = readInput(req.body);
    if (!input.name) return res.status(400).json({ message: "Give the role a name" });
    if (!covers(actorPermissions(req), input.permissions)) return res.status(403).json({ message: NO_STRONGER });
    if (await nameTaken(input.name)) return res.status(409).json({ message: `There is already a role called "${input.name}"` });

    const key = `CUSTOM_${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    await db.query(
      "INSERT INTO roles (role_key, name, description, permissions, created_on, updated_on) VALUES (?, ?, ?, ?, NOW(), NOW())",
      [key, input.name, input.description, JSON.stringify(input.permissions)]
    );
    res.status(201).json({ id: key, message: "Role created" });
  } catch (error) {
    next(error);
  }
};

/** Edits a custom role, or saves the company's own version of a built-in one (its name stays). */
exports.update = async (req, res, next) => {
  try {
    const key = roleKey(req.params.key);
    if (key === LOCKED_ROLE) return res.status(403).json({ message: "Super Admin always has everything and cannot be changed" });
    const input = readInput(req.body);
    const before = await permissionsFor(key);
    const actor = actorPermissions(req);
    if (!covers(actor, input.permissions) || !covers(actor, before)) return res.status(403).json({ message: NO_STRONGER });

    if (isBuiltIn(key)) {
      await db.query(
        `INSERT INTO roles (role_key, name, description, permissions, created_on, updated_on) VALUES (?, ?, ?, ?, NOW(), NOW())
         ON DUPLICATE KEY UPDATE description = VALUES(description), permissions = VALUES(permissions), updated_on = NOW()`,
        [key, BUILT_IN_LABELS[key], input.description, JSON.stringify(input.permissions)]
      );
      return res.json({ message: "Role saved" });
    }

    if (!input.name) return res.status(400).json({ message: "Give the role a name" });
    if (await nameTaken(input.name, key)) return res.status(409).json({ message: `There is already a role called "${input.name}"` });
    const [result] = await db.query(
      "UPDATE roles SET name = ?, description = ?, permissions = ?, updated_on = NOW() WHERE role_key = ?",
      [input.name, input.description, JSON.stringify(input.permissions), key]
    );
    if (!result.affectedRows) return res.status(404).json({ message: "Role not found" });
    res.json({ message: "Role saved" });
  } catch (error) {
    next(error);
  }
};

/** A built-in role back to its standard permissions. */
exports.reset = async (req, res, next) => {
  try {
    const key = roleKey(req.params.key);
    if (!isBuiltIn(key) || key === LOCKED_ROLE) return res.status(400).json({ message: "Only a changed built-in role can be reset" });
    const actor = actorPermissions(req);
    if (!covers(actor, BUILT_IN_PERMISSIONS[key]) || !covers(actor, await permissionsFor(key))) {
      return res.status(403).json({ message: NO_STRONGER });
    }
    await db.query("DELETE FROM roles WHERE role_key = ?", [key]);
    res.json({ message: "Role reset" });
  } catch (error) {
    next(error);
  }
};

/** Custom roles only, and only while nobody holds them, so nobody silently loses access. */
exports.remove = async (req, res, next) => {
  try {
    const key = roleKey(req.params.key);
    if (isBuiltIn(key)) return res.status(400).json({ message: "Built-in roles can't be deleted" });
    const [[{ n }]] = await db.query("SELECT COUNT(*) AS n FROM users WHERE UPPER(TRIM(user_role)) = ?", [key]);
    if (n > 0) return res.status(400).json({ message: `${n} ${n === 1 ? "person has" : "people have"} this role — give them another role first` });
    if (!covers(actorPermissions(req), await permissionsFor(key))) return res.status(403).json({ message: NO_STRONGER });
    const [result] = await db.query("DELETE FROM roles WHERE role_key = ?", [key]);
    if (!result.affectedRows) return res.status(404).json({ message: "Role not found" });
    res.json({ message: "Role deleted" });
  } catch (error) {
    next(error);
  }
};
