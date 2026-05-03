import express from "express";
import { createServer as createViteServer } from "vite";
import sqlite3 from "sqlite3";
import multer from "multer";
import cors from "cors";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Setup Database
const dbPath = process.env.NODE_ENV === "production" ? path.join(process.cwd(), "data", "database.sqlite") : path.join(__dirname, "database.sqlite");
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) console.error("Error opening database " + err.message);
  else console.log("Connected to the SQLite database.");
});

// Setup schema
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_name TEXT,
    phone TEXT,
    deceased_name TEXT,
    location_name TEXT,
    coordinates TEXT,
    monument_name TEXT,
    monument_price REAL,
    monument_installation_price REAL,
    tile_quantity INTEGER,
    tile_price REAL,
    foundation_info TEXT,
    foundation_area REAL,
    foundation_price REAL,
    delivery_info TEXT,
    delivery_price REAL,
    advance_payment REAL,
    status TEXT DEFAULT 'В ожидании',
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Add is_active column if it doesn't exist (for existing databases)
  db.run("ALTER TABLE orders ADD COLUMN is_active INTEGER DEFAULT 1", (err) => {
    // Ignore error if column already exists
  });

  // Add production_cost and other_costs columns
  db.run("ALTER TABLE orders ADD COLUMN production_cost REAL DEFAULT 0", () => {});
  db.run("ALTER TABLE orders ADD COLUMN other_costs REAL DEFAULT 0", () => {});
  db.run("ALTER TABLE orders ADD COLUMN items TEXT DEFAULT '[]'", () => {});

  db.run(`CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER,
    text TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(order_id) REFERENCES orders(id) ON DELETE CASCADE
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS photos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER,
    type TEXT, 
    filename TEXT,
    filepath TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(order_id) REFERENCES orders(id) ON DELETE CASCADE
  )`);
});

// Setup uploads path
const UPLOADS_DIR = process.env.NODE_ENV === "production" ? path.join(process.cwd(), "data", "uploads") : path.join(__dirname, "uploads");

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const orderId = req.params.orderId || 'general';
    const dir = path.join(UPLOADS_DIR, `order_${orderId}`);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());
  app.use('/uploads', express.static(UPLOADS_DIR));

  // --- API ROUTES ---

  // Get all orders
  app.get("/api/orders", (req, res) => {
    // Return early created orders first
    db.all("SELECT * FROM orders ORDER BY created_at ASC", [], (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows.map((row: any) => ({ ...row, items: row.items ? JSON.parse(row.items) : [] })));
    });
  });

  // Create new order
  app.post("/api/orders", (req, res) => {
    const {
      customer_name, phone, deceased_name, location_name, coordinates,
      monument_name, monument_price, monument_installation_price,
      tile_quantity, tile_price, foundation_info, foundation_area, foundation_price,
      delivery_info, delivery_price, advance_payment, status, production_cost, other_costs, items
    } = req.body;

    const itemsStr = items ? JSON.stringify(items) : '[]';

    const sql = `INSERT INTO orders (
      customer_name, phone, deceased_name, location_name, coordinates,
      monument_name, monument_price, monument_installation_price,
      tile_quantity, tile_price, foundation_info, foundation_area, foundation_price,
      delivery_info, delivery_price, advance_payment, status, production_cost, other_costs, items
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;

    const params = [
      customer_name, phone, deceased_name, location_name, coordinates,
      monument_name, monument_price, monument_installation_price,
      tile_quantity, tile_price, foundation_info, foundation_area, foundation_price,
      delivery_info, delivery_price, advance_payment, status || 'В ожидании',
      production_cost || 0, other_costs || 0, itemsStr
    ];

    db.run(sql, params, function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID });
    });
  });

  // Get order details including comments and photos
  app.get("/api/orders/:id", (req, res) => {
    const orderId = req.params.id;
    db.get("SELECT * FROM orders WHERE id = ?", [orderId], (err, order: any) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!order) return res.status(404).json({ error: "Order not found" });

      order.items = order.items ? JSON.parse(order.items) : [];

      db.all("SELECT * FROM comments WHERE order_id = ? ORDER BY created_at ASC", [orderId], (err, comments) => {
        if (err) return res.status(500).json({ error: err.message });
        
        db.all("SELECT * FROM photos WHERE order_id = ? ORDER BY created_at DESC", [orderId], (err, photos) => {
          if (err) return res.status(500).json({ error: err.message });
          
      res.json({ ...(order as object), comments, photos });
        });
      });
    });
  });

  // Update order
  app.put("/api/orders/:id", (req, res) => {
    const orderId = req.params.id;
    const {
      customer_name, phone, deceased_name, location_name, coordinates,
      monument_name, monument_price, monument_installation_price,
      tile_quantity, tile_price, foundation_info, foundation_area, foundation_price,
      delivery_info, delivery_price, advance_payment, status, production_cost, other_costs, items
    } = req.body;

    const itemsStr = items ? JSON.stringify(items) : '[]';

    const sql = `UPDATE orders SET
      customer_name = ?, phone = ?, deceased_name = ?, location_name = ?, coordinates = ?,
      monument_name = ?, monument_price = ?, monument_installation_price = ?,
      tile_quantity = ?, tile_price = ?, foundation_info = ?, foundation_area = ?, foundation_price = ?,
      delivery_info = ?, delivery_price = ?, advance_payment = ?, status = ?, production_cost = ?, other_costs = ?, items = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?`;

    const params = [
      customer_name, phone, deceased_name, location_name, coordinates,
      monument_name, monument_price, monument_installation_price,
      tile_quantity, tile_price, foundation_info, foundation_area, foundation_price,
      delivery_info, delivery_price, advance_payment, status, production_cost || 0, other_costs || 0, itemsStr, orderId
    ];

    db.run(sql, params, function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ updatedID: orderId, changes: this.changes });
    });
  });

  // Update order status only
  app.put("/api/orders/:id/status", (req, res) => {
    const { status } = req.body;
    db.run("UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [status, req.params.id], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ changes: this.changes });
    });
  });

  // Delete order (Soft Delete)
  app.delete("/api/orders/:id", (req, res) => {
    db.run("UPDATE orders SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [req.params.id], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ deletedID: req.params.id, changes: this.changes });
    });
  });

  // Restore order
  app.put("/api/orders/:id/restore", (req, res) => {
    db.run("UPDATE orders SET is_active = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [req.params.id], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ restoredID: req.params.id, changes: this.changes });
    });
  });

  // Add comment
  app.post("/api/orders/:id/comments", (req, res) => {
    const { text } = req.body;
    const orderId = req.params.id;
    db.run("INSERT INTO comments (order_id, text) VALUES (?, ?)", [orderId, text], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      
      db.get("SELECT * FROM comments WHERE id = ?", [this.lastID], (err, comment) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(comment);
      });
    });
  });

  // Upload photo
  app.post("/api/orders/:orderId/photos", upload.single('photo'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });
    
    const { type } = req.body; // 'BEFORE', 'AFTER', 'DOCUMENT'
    const orderId = req.params.orderId;
    const filename = req.file.filename;
    // Store relative path to access via express.static
    const filepath = `/uploads/order_${orderId}/${filename}`; 

    db.run("INSERT INTO photos (order_id, type, filename, filepath) VALUES (?, ?, ?, ?)", 
      [orderId, type || 'BEFORE', filename, filepath], 
      function(err) {
        if (err) return res.status(500).json({ error: err.message });
        
        db.get("SELECT * FROM photos WHERE id = ?", [this.lastID], (err, photo) => {
           if (err) return res.status(500).json({ error: err.message });
           res.json(photo);
        });
      }
    );
  });

  // Delete photo
  app.delete("/api/photos/:id", (req, res) => {
    const photoId = req.params.id;
    db.get("SELECT filepath FROM photos WHERE id = ?", [photoId], (err, photo) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!photo) return res.status(404).json({ error: "Photo not found" });

      db.run("DELETE FROM photos WHERE id = ?", [photoId], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        
      const absolutePath = path.join(process.cwd(), (photo as any).filepath);
        if (fs.existsSync(absolutePath)) {
           fs.unlinkSync(absolutePath);
        }
        res.json({ deletedID: photoId, changes: this.changes });
      });
    });
  });

  // --- VITE AND REACT FALLBACK ---
  if (process.env.NODE_ENV !== "production") {
    console.log("Setting up Vite middleware for development");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        host: "0.0.0.0"
        },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Express 5.0 compatible fallback
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
