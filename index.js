const cors = require("cors");
const express = require("express");
const mysql = require("mysql2/promise");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
const session = require("express-session");
const bcrypt = require("bcrypt");

const app = express();
app.use(express.json());

app.use(
  cors({
    credentials: true,
    origin: ["http://127.0.0.1:5500", "http://localhost:5500", "http://localhost:8010"],
  }),
);
app.use(cookieParser());

app.use(
  session({
    secret: "secret",
    resave: false,
    saveUninitialized: true,
  }),
);



const port = 8000;
const secret = "mysecret";

let conn = null;

// function init connection mysql
const initMySQL = async () => {
  conn = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "root",
    database: "tutorial",
  });
};

/* เราจะแก้ไข code ที่อยู่ตรงกลาง */
app.post("/register", async (req, res) => {
  const { email, password } = req.body;

  const [rows] = await conn.query("SELECT * FROM users WHERE email = ?", email);
  if (rows.length) {
    return res.status(400).send({ message: "Email is already registered" });
  }

  // Hash the password
  const hash = await bcrypt.hash(password, 10);
  // 10 = salt (การสุ่มค่าเพื่อเพิ่มความซับซ้อนในการเข้ารหัส)
  // และมันจะถูกนำมาใช้ตอน compare

  // Store the user data
  const userData = { email, password: hash };

  try {
    const result = await conn.query("INSERT INTO users SET ?", userData);
  } catch (error) {
    console.error(error);
    res.status(400).json({
      message: "insert fail",
      error,
    });
  }

  res.status(201).send({ message: "User registered successfully" });

});


app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await conn.query("SELECT * FROM users WHERE email = ?", email);
    const userData = rows[0];
    const match = await bcrypt.compare(password, userData.password);

    if (!match) {
      return res.status(400).json({ message: "login fail" });
    } 

    // // create token
    // const token = jwt.sign({ email, role: 'admin' }, secret, {expiresIn: "1h"});
    // res.cookie ("token", token, { 
    //   maxAge: 3600000, // 1 hour
    //   httpOnly: true,
    //   secure: true,
    //   sameSite: 'none',
    // });


    req.session.userId = userData.id
    req.session.user = userData

    return res.json({ message: "login success" });

    } catch (error) {
    console.error(error);
    return res.status(400).json({
      message: "login fail",
      error,
    });
  }

});

app.get("/profile", async (req, res) => {
  // const token = req.headers.authorization?.split(" ")[1];
  // if (!token) {
  //   return res.status(401).json({ message: "No token provided" });
  // }
  // const token = req.cookies.token;
  // if (!token) {
  //   return res.status(401).json({ message: "No token provided" });
  // }

  if (!req.session.userId) {
    return res.status(401).json({ message: "Not authenticated" });
  }
  try {
    // const decoded = jwt.verify(token, secret);

    const [rows] = await conn.query("SELECT * FROM users");
    return res.json({ profile: rows });

  } catch (error) {
    console.error(error);
    return res.status(401).json({ message: "Invalid token", error });
  }
});
// Listen
app.listen(port, async () => {
  await initMySQL();
  console.log("Server started at port 8000");
});