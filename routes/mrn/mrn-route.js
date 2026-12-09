const express = require("express");
const mrnController = require("../../controllers/mrn/mrn-controller");
const mrnRouter = express.Router();

/**
 * @swagger
 * tags:
 *   name: MRN
 *   description: Material Requisition Notes (requests for stock; stock drops when an Issue Note issues them)
 */

/**
 * @swagger
 * /mrn:
 *   get:
 *     summary: All MRNs with their items, newest first
 *     tags: [MRN]
 *     parameters:
 *       - name: status
 *         in: query
 *         schema: { type: string, example: PENDING }
 *   post:
 *     summary: Create an MRN; the number comes from Settings > Document numbering
 *     tags: [MRN]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               mrn_date: { type: string, example: "2026-12-09" }
 *               remarks: { type: string }
 *               created_by: { type: string }
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     item_id: { type: integer }
 *                     quantity: { type: number }
 */
mrnRouter.route("/").get(mrnController.getAll).post(mrnController.create);

/**
 * @swagger
 * /mrn/next-number:
 *   get:
 *     summary: The number the next MRN will get
 *     tags: [MRN]
 */
mrnRouter.get("/next-number", mrnController.getNextNumber);

/**
 * @swagger
 * /mrn/{id}:
 *   get:
 *     summary: One MRN with its items
 *     tags: [MRN]
 *   put:
 *     summary: Update a PENDING MRN (same body as create, with updated_by)
 *     tags: [MRN]
 *   delete:
 *     summary: Delete a PENDING MRN
 *     tags: [MRN]
 */
mrnRouter.route("/:id").get(mrnController.getById).put(mrnController.update).delete(mrnController.remove);

module.exports = mrnRouter;
