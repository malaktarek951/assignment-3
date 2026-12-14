const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const FILE = path.join(__dirname, "users.json");

app.use(express.json());

// ---------- File helpers (fs module only, no in-memory storage) ----------
const readUsers = () => {
  if (!fs.existsSync(FILE)) return [];
  const data = fs.readFileSync(FILE, "utf-8");
  return data.trim() ? JSON.parse(data) : [];
};
const writeUsers = (users) =>
  fs.writeFileSync(FILE, JSON.stringify(users, null, 2));

// ---------- 1. Add user ----------
app.post("/user", (req, res) => {
  const { name, age, email } = req.body || {};
  if (!name || age === undefined || !email) {
    return res.status(400).json({ message: "name, age and email are required." });
  }
  const users = readUsers();
  const exists = users.some(
    (u) => u.email.toLowerCase() === String(email).toLowerCase()
  );
  if (exists) return res.status(409).json({ message: "Email already exists." });

  const id = users.length ? Math.max(...users.map((u) => u.id)) + 1 : 1;
  users.push({ id, name, age: Number(age), email });
  writeUsers(users);
  res.status(201).json({ message: "User added successfully." });
});

// ---------- 4. Get user by name (before /user/:id) ----------
app.get("/user/getByName", (req, res) => {
  const { name } = req.query;
  if (!name) return res.status(400).json({ message: "name query is required." });
  const user = readUsers().find(
    (u) => u.name.toLowerCase() === String(name).toLowerCase()
  );
  if (!user) return res.status(404).json({ message: "User name not found." });
  res.json(user);
});

// ---------- 6. Filter by minimum age (before /user/:id) ----------
app.get("/user/filter", (req, res) => {
  const minAge = Number(req.query.minAge);
  if (Number.isNaN(minAge)) {
    return res.status(400).json({ message: "minAge query must be a number." });
  }
  const result = readUsers().filter((u) => u.age >= minAge);
  if (!result.length) return res.status(404).json({ message: "no user found" });
  res.json(result);
});

// ---------- 5. Get all users ----------
app.get("/user", (req, res) => {
  res.json(readUsers());
});

// ---------- 7. Get user by id ----------
app.get("/user/:id", (req, res) => {
  const user = readUsers().find((u) => u.id === Number(req.params.id));
  if (!user) return res.status(404).json({ message: "User not found." });
  res.json(user);
});

// ---------- 2. Update user ----------
app.patch("/user/:id", (req, res) => {
  const id = Number(req.params.id);
  const users = readUsers();
  const index = users.findIndex((u) => u.id === id);
  if (index === -1) return res.status(404).json({ message: "User ID not found." });

  const body = req.body || {};
  const updated = [];
  for (const field of ["name", "age", "email"]) {
    if (body[field] === undefined) continue;
    if (
      field === "email" &&
      users.some(
        (u) => u.id !== id && u.email.toLowerCase() === String(body.email).toLowerCase()
      )
    ) {
      return res.status(409).json({ message: "Email already exists." });
    }
    users[index][field] = field === "age" ? Number(body[field]) : body[field];
    updated.push(field);
  }
  if (!updated.length) {
    return res.status(400).json({ message: "Provide name, age or email to update." });
  }
  writeUsers(users);
  res.json({ message: `User ${updated.join(", ")} updated successfully.` });
});

// ---------- 3. Delete user (id from params OR body) ----------
app.delete("/user{/:id}", (req, res) => {
  const id = Number(req.params.id ?? req.body?.id);
  if (Number.isNaN(id)) {
    return res.status(400).json({ message: "User id is required (params or body)." });
  }
  const users = readUsers();
  const index = users.findIndex((u) => u.id === id);
  if (index === -1) return res.status(404).json({ message: "User ID not found." });
  users.splice(index, 1);
  writeUsers(users);
  res.json({ message: "User deleted successfully." });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));