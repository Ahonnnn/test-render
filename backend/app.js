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
        app: process.env.APP_NAME || "Simple Task Manager API",
        developer: "Phiong Herson",
        role: "Back-End Developer",
        version: process.env.APP_VERSION || "1.0.0",
        environment: process.env.APP_ENV || "development",
        debug: process.env.APP_DEBUG === "true",
        status: "Running"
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




app.get("/api/tasks", (req, res) => res.json(tasks));
app.get("/health", (req, res) => {
    res.status(200).json({ status: "healthy" });
});
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});
