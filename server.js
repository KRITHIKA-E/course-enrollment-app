const express = require("express");
const bodyParser = require("body-parser");
const session = require("express-session");
const xlsx = require("xlsx");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

app.use(session({
  secret: "secret123",
  resave: false,
  saveUninitialized: true
}));

const FILE = path.join(__dirname, "enrollments.xlsx");

app.get("/", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.post("/submit", (req, res) => {
  const { name, department, phone, willing } = req.body;
  let data = [{ Name: name, Department: department, Phone: phone, Willing: willing }];

  if (fs.existsSync(FILE)) {
    const workbook = xlsx.readFile(FILE);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const existing = xlsx.utils.sheet_to_json(sheet);
    data = existing.concat(data);
    const newSheet = xlsx.utils.json_to_sheet(data);
    workbook.Sheets[workbook.SheetNames[0]] = newSheet;
    xlsx.writeFile(workbook, FILE);
  } else {
    const workbook = xlsx.utils.book_new();
    const sheet = xlsx.utils.json_to_sheet(data);
    xlsx.utils.book_append_sheet(workbook, sheet, "Enrollments");
    xlsx.writeFile(workbook, FILE);
  }

  res.sendFile(path.join(__dirname, "public", "success.html"));
});

app.get("/login", (req, res) => res.sendFile(path.join(__dirname, "public", "login.html")));

app.post("/login", (req, res) => {
  const { username, password } = req.body;
  if (username === "admin" && password === "1234") {
    req.session.user = username;
    res.redirect("/admin");
  } else {
    res.send(`<h2>❌ Invalid credentials<br><a href="/login">Try again</a></h2>`);
  }
});

app.get("/admin", (req, res) => {
  if (req.session.user) {
    res.sendFile(path.join(__dirname, "public", "admin.html"));
  } else {
    res.redirect("/login");
  }
});

app.get("/download", (req, res) => {
  if (req.session.user) {
    const filePath = path.join(__dirname, "enrollments.xlsx");
    if (fs.existsSync(filePath)) {
      res.download(filePath, "course_enrollments.xlsx");
    } else {
      res.send("<h2>No enrollments yet 😅</h2>");
    }
  } else {
    res.redirect("/login");
  }
});

app.get("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/"));
});

app.listen(3000, () => console.log("🚀 Running on http://localhost:3000"));
