const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");
const app = express();
app.use(cors());
app.use(express.json());
const PORT = process.env.PORT || 3000;
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5000
});
async function initializeDatabase() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS tasks (
            id SERIAL PRIMARY KEY,
            title VARCHAR(150) NOT NULL,
            completed BOOLEAN NOT NULL DEFAULT FALSE
        )
    `);
    console.log("Database connected successfully");
}
app.get("/", (req, res) => {
    res.json({
        app: process.env.APP_NAME || "Simple Task Manager API",
        developer: "Phiong Herson",
        role: "Back-End Developer",
        version: process.env.APP_VERSION || "1.0.0",
        environment: process.env.APP_ENV || "development",
        debug: process.env.APP_DEBUG === "true",
        status: "Running"
    });
});

app.get("/api/about", (req, res) => {
    res.json({
        name: "Simple Task Manager",
        description: "Aplikasi manajemen tugas sederhana",
        framework: "Express.js",
        platform: "Render",
        deployment: "Automatic Deployment"
    });
});

app.get("/api/config", (req, res) => {
    res.json({
        app_name: process.env.APP_NAME || "Simple Task Manager",
        app_version: process.env.APP_VERSION || "1.0.0",
        app_env: process.env.APP_ENV || "development",
        app_debug: process.env.APP_DEBUG === "true"
    });
});

app.get("/api/tasks", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM tasks ORDER BY id ASC"
        );
        res.json(result.rows);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Gagal mengambil data" });
    }
});
app.post("/api/tasks", async (req, res) => {
    try {
        const { title } = req.body || {};
        if (typeof title !== "string" || !title.trim() ||
            title.trim().length > 150) {
            return res.status(400).json({ message: "Judul tugas tidak valid" });
        }
        const result = await pool.query(
            "INSERT INTO tasks (title) VALUES ($1) RETURNING *",
            [title.trim()]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Gagal menambahkan tugas" });
    }
});
app.patch("/api/tasks/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { completed } = req.body || {};
        if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) {
            return res.status(400).json({ message: "ID tidak valid" });
        }
        if (typeof completed !== "boolean") {
            return res.status(400).json({ message: "Status harus berupa boolean" });
        }
        const result = await pool.query(
            "UPDATE tasks SET completed = $1 WHERE id = $2 RETURNING *",
            [completed, id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ message: "Tugas tidak ditemukan" });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Gagal memperbarui tugas" });
    }
});

app.delete("/api/tasks/:id", async (req, res) => {
    try {
        const { id } = req.params;
        if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) {
            return res.status(400).json({ message: "ID tidak valid" });
        }
        const result = await pool.query(
            "DELETE FROM tasks WHERE id = $1 RETURNING id", [id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ message: "Tugas tidak ditemukan" });
        }
        res.json({ message: "Tugas berhasil dihapus" });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Gagal menghapus tugas" });
    }
});
app.get("/health", async (req, res) => {
    try {
        await pool.query("SELECT 1");
        res.status(200).json({ status: "healthy", database: "connected" });
    } catch (error) {
        res.status(503).json({ status: "unhealthy", database: "disconnected" });
    }
});
async function startServer() {
    try {
        if (!process.env.DATABASE_URL) {
            throw new Error("DATABASE_URL belum dikonfigurasi");
        }
        await initializeDatabase();
        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Startup failed:", error.message);
        process.exit(1);
    }
}
startServer();
