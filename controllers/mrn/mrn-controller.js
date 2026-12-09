const pool = require("../../sql-connection");
const { buildSequenceRegex } = require("../jobs/jobs-controller");

const db = () => pool.promise();
const DEFAULT_TEMPLATE = "MRN/####/YY";

/** The next MRN number from the format in Settings > Document numbering, e.g. MRN/0007/26 */
async function nextMrnNo(conn) {
  const [[format]] = await conn.query("SELECT template FROM document_number_formats WHERE doc_type = 'MRN'");
  const template = format?.template || DEFAULT_TEMPLATE;
  const regex = buildSequenceRegex(template);
  const [rows] = await conn.query("SELECT mrn_no FROM material_requisition_notes WHERE mrn_no LIKE ?", [
    template.replace("####", "%").replace("YY", "__"),
  ]);
  const max = rows.reduce((m, r) => Math.max(m, Number(String(r.mrn_no).match(regex)?.[1] || 0)), 0);

  const year = String(new Date().getFullYear()).slice(-2);
  const [before, after] = template.split("####");
  return before.replace("YY", year) + String(max + 1).padStart(4, "0") + after.replace("YY", year);
}

/** Notes with their items; status narrows the list (e.g. PENDING for the Issue Note dropdown) */
async function loadNotes(where = "", params = []) {
  const [notes] = await db().query(
    `SELECT id, mrn_no, DATE_FORMAT(mrn_date, '%Y-%m-%d') AS mrn_date, remarks, status, issue_note_id,
            created_by, created_on, updated_by, updated_on
     FROM material_requisition_notes ${where} ORDER BY id DESC`,
    params
  );
  if (notes.length === 0) return [];

  const [items] = await db().query(
    `SELECT i.id, i.mrn_id, i.item_id, i.item_name, i.quantity, mi.unit_of_measure
     FROM material_requisition_items i
     LEFT JOIN main_inventory mi ON mi.item_id = i.item_id
     WHERE i.mrn_id IN (?) ORDER BY i.id`,
    [notes.map((n) => n.id)]
  );
  return notes.map((n) => ({ ...n, items: items.filter((i) => i.mrn_id === n.id) }));
}

/** Checks the items and returns them with the stock name they are saved under, or a message */
async function cleanItems(conn, items) {
  if (!Array.isArray(items) || items.length === 0) return { error: "Add at least one item" };
  const ids = items.map((i) => Number(i.item_id));
  if (ids.some((id) => !id)) return { error: "Pick an item for every row" };
  if (items.some((i) => !(Number(i.quantity) > 0))) return { error: "Every item needs a quantity above 0" };

  const [stock] = await conn.query(
    "SELECT item_id, item_sub_category, item_name, size FROM main_inventory WHERE item_id IN (?)",
    [ids]
  );
  const byId = new Map(stock.map((s) => [s.item_id, s]));
  const missing = ids.find((id) => !byId.has(id));
  if (missing) return { error: `Item ${missing} is not in stock list` };

  return {
    items: items.map((i) => {
      const s = byId.get(Number(i.item_id));
      const name = [s.item_sub_category, s.item_name, s.size].filter(Boolean).join(" ").trim();
      return [Number(i.item_id), name, Number(i.quantity)];
    }),
  };
}

async function saveItems(conn, mrnId, items) {
  await conn.query("DELETE FROM material_requisition_items WHERE mrn_id = ?", [mrnId]);
  await conn.query("INSERT INTO material_requisition_items (mrn_id, item_id, item_name, quantity) VALUES ?", [
    items.map((i) => [mrnId, ...i]),
  ]);
}

function fail(res, error, context) {
  console.error(`${context}:`, error);
  return res.status(500).json({ message: context, error: error.message });
}

exports.getAll = async (req, res) => {
  try {
    const { status } = req.query;
    res.json(status ? await loadNotes("WHERE status = ?", [String(status).toUpperCase()]) : await loadNotes());
  } catch (error) {
    fail(res, error, "Error fetching MRNs");
  }
};

exports.getNextNumber = async (req, res) => {
  try {
    res.json({ mrn_no: await nextMrnNo(db()) });
  } catch (error) {
    fail(res, error, "Error getting the next MRN number");
  }
};

exports.getById = async (req, res) => {
  try {
    const [note] = await loadNotes("WHERE id = ?", [req.params.id]);
    if (!note) return res.status(404).json({ message: "MRN not found" });
    res.json(note);
  } catch (error) {
    fail(res, error, "Error fetching MRN");
  }
};

exports.create = async (req, res) => {
  const { mrn_date, remarks, items, created_by } = req.body;
  if (!mrn_date) return res.status(400).json({ message: "MRN date is required" });

  const conn = await db().getConnection();
  try {
    const checked = await cleanItems(conn, items);
    if (checked.error) return res.status(400).json({ message: checked.error });

    await conn.beginTransaction();
    // ponytail: two saves in the same instant can pick the same number; the unique key refuses the second (409)
    const mrnNo = await nextMrnNo(conn);
    const [result] = await conn.query(
      `INSERT INTO material_requisition_notes (mrn_no, mrn_date, remarks, status, created_by, created_on)
       VALUES (?, ?, ?, 'PENDING', ?, NOW())`,
      [mrnNo, mrn_date, remarks || null, created_by || null]
    );
    await saveItems(conn, result.insertId, checked.items);
    await conn.commit();
    res.status(201).json({ message: "MRN created", id: result.insertId, mrn_no: mrnNo });
  } catch (error) {
    await conn.rollback();
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "That MRN number was just taken. Save again." });
    fail(res, error, "Error creating MRN");
  } finally {
    conn.release();
  }
};

exports.update = async (req, res) => {
  const { mrn_date, remarks, items, updated_by } = req.body;
  if (!mrn_date) return res.status(400).json({ message: "MRN date is required" });

  const conn = await db().getConnection();
  try {
    const checked = await cleanItems(conn, items);
    if (checked.error) return res.status(400).json({ message: checked.error });

    await conn.beginTransaction();
    const [[note]] = await conn.query("SELECT status FROM material_requisition_notes WHERE id = ? FOR UPDATE", [req.params.id]);
    if (!note) {
      await conn.rollback();
      return res.status(404).json({ message: "MRN not found" });
    }
    if (note.status !== "PENDING") {
      await conn.rollback();
      return res.status(409).json({ message: "This MRN has already been issued and can't be changed" });
    }
    await conn.query(
      "UPDATE material_requisition_notes SET mrn_date = ?, remarks = ?, updated_by = ?, updated_on = NOW() WHERE id = ?",
      [mrn_date, remarks || null, updated_by || null, req.params.id]
    );
    await saveItems(conn, req.params.id, checked.items);
    await conn.commit();
    res.json({ message: "MRN updated" });
  } catch (error) {
    await conn.rollback();
    fail(res, error, "Error updating MRN");
  } finally {
    conn.release();
  }
};

exports.remove = async (req, res) => {
  const conn = await db().getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.query("DELETE FROM material_requisition_notes WHERE id = ? AND status = 'PENDING'", [
      req.params.id,
    ]);
    if (result.affectedRows === 0) {
      await conn.rollback();
      const [[exists]] = await conn.query("SELECT 1 AS found FROM material_requisition_notes WHERE id = ?", [req.params.id]);
      return exists
        ? res.status(409).json({ message: "This MRN has already been issued. Delete its Issue Note first." })
        : res.status(404).json({ message: "MRN not found" });
    }
    await conn.query("DELETE FROM material_requisition_items WHERE mrn_id = ?", [req.params.id]);
    await conn.commit();
    res.json({ message: "MRN deleted" });
  } catch (error) {
    await conn.rollback();
    fail(res, error, "Error deleting MRN");
  } finally {
    conn.release();
  }
};
