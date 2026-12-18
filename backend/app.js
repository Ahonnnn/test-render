
const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");
const fs = require("fs");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Koneksi PostgreSQL
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5000
});

// Membuat tabel secara otomatis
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

// Endpoint utama
app.get("/", (req, res) => {
    res.json({
        app: process.env.APP_NAME || "Simple Task Manager",
        developer: "Phiong Herson",
        role: "Back-End Developer",
        version: process.env.APP_VERSION || "2.0.0",
        environment: process.env.APP_ENV || "development",
        debug: process.env.APP_DEBUG === "true",
        status: "Running"
    });
});

// Informasi aplikasi
app.get("/api/about", (req, res) => {
    res.json({
        name: "Simple Task Manager",
        description: "Aplikasi manajemen tugas sederhana",
        framework: "Express.js",
        platform: "Render",
        deployment: "Automatic Deployment",
        database: "PostgreSQL"
    });
});

// Environment Variables
app.get("/api/config", (req, res) => {
    res.json({
        app_name: process.env.APP_NAME || "Simple Task Manager",
        app_version: process.env.APP_VERSION || "2.0.0",
        app_env: process.env.APP_ENV || "development",
        app_debug: process.env.APP_DEBUG === "true"
    });
});

// READ: Menampilkan semua tugas
app.get("/api/tasks", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM tasks ORDER BY id ASC"
        );

        res.json(result.rows);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: "Gagal mengambil data"
        });
    }
});

// CREATE: Menambahkan tugas
app.post("/api/tasks", async (req, res) => {
    try {
        const { title } = req.body || {};

        if (
            typeof title !== "string" ||
            !title.trim() ||
            title.trim().length > 150
        ) {
            return res.status(400).json({
                message: "Judul tugas tidak valid"
            });
        }

        const result = await pool.query(
            "INSERT INTO tasks (title) VALUES ($1) RETURNING *",
            [title.trim()]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: "Gagal menambahkan tugas"
        });
    }
});

// UPDATE: Mengubah status tugas
app.patch("/api/tasks/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { completed } = req.body || {};

        if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) {
            return res.status(400).json({
                message: "ID tidak valid"
            });
        }

        if (typeof completed !== "boolean") {
            return res.status(400).json({
                message: "Status harus berupa boolean"
            });
        }

        const result = await pool.query(
            `UPDATE tasks
             SET completed = $1
             WHERE id = $2
             RETURNING *`,
            [completed, id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                message: "Tugas tidak ditemukan"
            });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: "Gagal memperbarui tugas"
        });
    }
});

// DELETE: Menghapus tugas
app.delete("/api/tasks/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) {
            return res.status(400).json({
                message: "ID tidak valid"
            });
        }

        const result = await pool.query(
            "DELETE FROM tasks WHERE id = $1 RETURNING id",
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                message: "Tugas tidak ditemukan"
            });
        }

        res.json({
            message: "Tugas berhasil dihapus"
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: "Gagal menghapus tugas"
        });
    }
});

// Health Check untuk QA / Tester
app.get("/health", async (req, res) => {
    try {
        await pool.query("SELECT 1");

        res.status(200).json({
            status: "healthy",
            database: "connected"
        });
    } catch (error) {
        res.status(503).json({
            status: "unhealthy",
            database: "disconnected"
        });
    }
});


// Endpoint demonstrasi Secret Files
app.get("/api/secret-status", (req, res) => {
    try {
        // Lokasi Secret File pada server Render
        const secretPath = "/etc/secrets/config.json";

        // Membaca file konfigurasi
        const fileContent = fs.readFileSync(
            secretPath,
            "utf8"
        );

        // Mengubah JSON menjadi object JavaScript
        const config = JSON.parse(fileContent);

        // Memastikan API Key tersedia
        const hasApiKey =
            typeof config.api_key === "string" &&
            config.api_key.trim().length > 0;

        if (!hasApiKey) {
            return res.status(503).json({
                status: "error",
                message: "Secret configuration incomplete"
            });
        }

        // Mengirim informasi yang aman ditampilkan
        res.status(200).json({
            status: "success",
            message: "Secret file successfully loaded",
            service: config.service,
            notification_enabled: config.notification_enabled,
            max_tasks: config.max_tasks,
            api_key_available: hasApiKey
        });

    } catch (error) {
        console.error("Failed to load secret configuration");

        res.status(503).json({
            status: "error",
            message: "Secret file unavailable or invalid"
        });
    }
});


// Menjalankan server setelah database siap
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