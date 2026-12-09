const express = require("express");
const roles = require("../../controllers/roles/role-controller");
const roleRouter = express.Router();

/**
 * @swagger
 * tags:
 *   name: Roles
 *   description: Roles and what each can do (Settings → Roles)
 */

/**
 * @swagger
 * /api/v1/roles/catalog:
 *   get:
 *     summary: Every permission a role can be given
 *     tags: [Roles]
 */
roleRouter.get("/catalog", roles.catalog);

/**
 * @swagger
 * /api/v1/roles:
 *   get:
 *     summary: Built-in and custom roles with their permissions and user counts
 *     tags: [Roles]
 *   post:
 *     summary: Create a custom role (needs role.manage)
 *     tags: [Roles]
 */
roleRouter.route("/").get(roles.list).post(roles.requirePermission("role.manage"), roles.create);

/**
 * @swagger
 * /api/v1/roles/{key}:
 *   put:
 *     summary: Edit a role; for a built-in role this saves the company's version (needs role.manage)
 *     tags: [Roles]
 *   delete:
 *     summary: Delete a custom role nobody holds (needs role.manage)
 *     tags: [Roles]
 */
roleRouter
  .route("/:key")
  .put(roles.requirePermission("role.manage"), roles.update)
  .delete(roles.requirePermission("role.manage"), roles.remove);

/**
 * @swagger
 * /api/v1/roles/{key}/reset:
 *   post:
 *     summary: Put a built-in role back to its standard permissions (needs role.manage)
 *     tags: [Roles]
 */
roleRouter.post("/:key/reset", roles.requirePermission("role.manage"), roles.reset);

module.exports = roleRouter;
