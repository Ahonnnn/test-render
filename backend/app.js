const express = require("express");
const cors = require("cors");
const app = express();
app.use(cors());
app.use(express.json());
const PORT = process.env.PORT || 3000;

const tasks = [
    { id: 1, title: "Belajar Render", completed: false },
    { id: 2, title: "Membuat REST API", completed: true }
];

app.get("/", (req, res) => {
    res.json({
        app: "Simple Task Manager API",
        developer: "Phiong Herson",
        role: "Back-End Developer",
        version: "2.0.0",
        status: "Running",
        message: "Auto Deploy Berhasil"

    });
});
app.get("/api/tasks", (req, res) => res.json(tasks));
app.get("/health", (req, res) => {
    res.status(200).json({ status: "healthy" });
});
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});
