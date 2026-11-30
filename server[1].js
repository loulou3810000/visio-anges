const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "change-moi";
app.use(express.static(path.join(__dirname, "public")));
const users = new Map();

io.on("connection", socket => {
  socket.on("join", ({ name, password } = {}) => {
    name = String(name || "Invité").trim().slice(0, 24) || "Invité";
    const role = password === ADMIN_PASSWORD ? "admin" : "nouveau";
    users.set(socket.id, { id: socket.id, name, role });
    socket.join("salon");
    socket.emit("joined", { id: socket.id, role, users: [...users.values()] });
    socket.broadcast.to("salon").emit("user-joined", users.get(socket.id));
  });
  socket.on("signal", ({ to, data }) => {
    if (users.has(socket.id) && users.has(to)) io.to(to).emit("signal", { from: socket.id, data });
  });
  socket.on("chat", ({ text }) => {\n    const user = users.get(socket.id);\n    if (user && typeof text === "string") io.to("salon").emit("chat", { name: user.name, role: user.role, text: text.slice(0, 500) });\n  });\n  socket.on("admin-role", ({ target, role }) => {
    if (users.get(socket.id)?.role !== "admin" || !users.has(target)) return;
    if (!["admin", "moderateur", "ami", "nouveau"].includes(role)) return;
    users.get(target).role = role;
    io.to("salon").emit("users", [...users.values()]);
  });
  socket.on("disconnect", () => {
    const user = users.get(socket.id);
    users.delete(socket.id);
    if (user) io.to("salon").emit("user-left", socket.id);
  });
});
server.listen(PORT, () => console.log(`Visio Anges prêt sur le port ${PORT}`));
