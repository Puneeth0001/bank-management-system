// -------------------------------------
// BANK SYSTEM (MySQL Integration)
// -------------------------------------
const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const mysql = require("mysql2");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// -------------------------------------
// MySQL Connection
// -------------------------------------
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "Puni@636",
  database: "bank",
});

db.connect((err) => {
  if (err) console.error("❌ MySQL connection failed:", err);
  else console.log("✅ Connected to MySQL Database");
});

// -------------------------------------
// Helper: Generate Account Number
// -------------------------------------
const generateAccountNumber = () =>
  `ACC${Math.floor(1000000000 + Math.random() * 9000000000)}`;

// -------------------------------------
// Serve static files (frontend)
// -------------------------------------
app.use(express.static("public"));
app.get("/", (req, res) => res.sendFile(__dirname + "/public/login.html"));

// -------------------------------------
// REGISTER
// -------------------------------------
app.post("/register", (req, res) => {
  const { fullName, address, email, phone, dob, password, confirmPassword } = req.body;

  if (password !== confirmPassword)
    return res.json({ success: false, message: "Passwords do not match" });

  db.query("SELECT * FROM Customer WHERE email = ?", [email], (err, result) => {
    if (err) return res.json({ success: false, message: "Database error" });
    if (result.length > 0)
      return res.json({ success: false, message: "Email already registered" });

    const accountNumber = generateAccountNumber();
    const date = new Date().toISOString().split("T")[0];

    const sqlCustomer =
      "INSERT INTO Customer (name, address, email, date_of_birth, id_proof, phone) VALUES (?, ?, ?, ?, ?, ?)";
    db.query(sqlCustomer, [fullName, address, email, dob, "Aadhar", phone], (err, custResult) => {
      if (err)
        return res.json({ success: false, message: "Error creating customer" });

      const customerId = custResult.insertId;

      const sqlAccount =
        "INSERT INTO Account (customer_id, branch_id, account_type, balance, date_opened, status, account_number) VALUES (?, 1, 'Savings', 0.00, ?, 'Active', ?)";
      db.query(sqlAccount, [customerId, date, accountNumber], (err) => {
        if (err)
          return res.json({ success: false, message: "Error creating account" });

        const sqlAuth =
          "INSERT INTO Authorization (customer_id, username, password_hash, role) VALUES (?, ?, ?, 'Customer')";
        db.query(sqlAuth, [customerId, email, password], (err) => {
          if (err)
            return res.json({
              success: false,
              message: "Error creating credentials",
            });

          res.json({
            success: true,
            message: "User registered successfully!",
            accountNumber,
          });
        });
      });
    });
  });
});

// -------------------------------------
// LOGIN
// -------------------------------------
app.post("/login", (req, res) => {
  const { accountNumber, password } = req.body;

  const sql = `
    SELECT c.name AS fullName, c.email, c.address, a.account_number, a.balance, au.password_hash
    FROM Customer c
    JOIN Account a ON c.customer_id = a.customer_id
    JOIN Authorization au ON c.customer_id = au.customer_id
    WHERE a.account_number = ?`;

  db.query(sql, [accountNumber], (err, result) => {
    if (err) return res.json({ success: false, message: "Database error" });
    if (result.length === 0)
      return res.json({ success: false, message: "Account not found" });

    const user = result[0];
    if (password === user.password_hash) {
      res.json({
        success: true,
        fullName: user.fullName,
        accountNumber: user.account_number,
        email: user.email,
        address: user.address,
      });
    } else {
      res.json({ success: false, message: "Invalid password" });
    }
  });
});

// -------------------------------------
// CHECK BALANCE
// -------------------------------------
app.post("/check-balance", (req, res) => {
  const { accountNumber, password } = req.body;

  const sql = `
    SELECT a.balance, au.password_hash
    FROM Account a
    JOIN Authorization au ON a.customer_id = au.customer_id
    WHERE a.account_number = ?`;

  db.query(sql, [accountNumber], (err, result) => {
    if (err) return res.json({ success: false, message: "Database error" });
    if (result.length === 0)
      return res.json({ success: false, message: "Account not found" });

    const user = result[0];
    if (password === user.password_hash) {
      res.json({ success: true, balance: user.balance });
    } else {
      res.json({ success: false, message: "Invalid password" });
    }
  });
});

// ADD MONEY (with Transaction logging)
app.post("/add-money", (req, res) => {
  const { accountNumber, amount } = req.body;

  if (!amount || amount <= 0)
    return res.json({ success: false, message: "Invalid amount" });

  // Verify account exists first
  db.query("SELECT account_number FROM Account WHERE account_number = ?", [accountNumber], (err, accResult) => {
    if (err) return res.json({ success: false, message: "Database error" });
    if (accResult.length === 0)
      return res.json({ success: false, message: "Account not found" });

    db.beginTransaction((err) => {
      if (err) return res.json({ success: false, message: "Transaction start error" });

      const updateSql = "UPDATE Account SET balance = balance + ? WHERE account_number = ?";
      db.query(updateSql, [amount, accountNumber], (err, result) => {
        if (err)
          return db.rollback(() =>
            res.json({ success: false, message: "Error adding money" })
          );

        const insertTxn = `
          INSERT INTO Transactions (from_account, to_account, amount, transaction_type, description)
          VALUES (?, ?, ?, 'Deposit', 'Money added to account')
        `;
        db.query(insertTxn, [accountNumber, accountNumber, amount], (err) => {
          if (err)
            return db.rollback(() =>
              res.json({ success: false, message: "Error logging transaction" })
            );

          db.commit((err) => {
            if (err)
              return db.rollback(() =>
                res.json({ success: false, message: "Commit failed" })
              );
            res.json({ success: true, message: "Money added successfully" });
          });
        });
      });
    });
  });
});


// SEND MONEY (with Transaction logging)
app.post("/send-money", (req, res) => {
  const { senderAccount, recipientAccount, amount } = req.body;

  if (!amount || amount <= 0)
    return res.json({ success: false, message: "Invalid amount" });

  // Check both accounts
  db.query(
    "SELECT account_number, balance FROM Account WHERE account_number IN (?, ?)",
    [senderAccount, recipientAccount],
    (err, result) => {
      if (err) return res.json({ success: false, message: "Database error" });
      if (result.length < 2)
        return res.json({ success: false, message: "Invalid sender or recipient account" });

      const sender = result.find(r => r.account_number === senderAccount);
      const receiver = result.find(r => r.account_number === recipientAccount);
      if (!sender || sender.balance < amount)
        return res.json({ success: false, message: "Insufficient balance" });

      db.beginTransaction((err) => {
        if (err)
          return res.json({ success: false, message: "Transaction start error" });

        db.query("UPDATE Account SET balance = balance - ? WHERE account_number = ?", [amount, senderAccount], (err) => {
          if (err)
            return db.rollback(() =>
              res.json({ success: false, message: "Error debiting sender" })
            );

          db.query("UPDATE Account SET balance = balance + ? WHERE account_number = ?", [amount, recipientAccount], (err) => {
            if (err)
              return db.rollback(() =>
                res.json({ success: false, message: "Error crediting receiver" })
              );

            const logSql = `
              INSERT INTO Transactions (from_account, to_account, amount, transaction_type, description)
              VALUES (?, ?, ?, 'Transfer', 'Money sent successfully')
            `;
            db.query(logSql, [senderAccount, recipientAccount, amount], (err) => {
              if (err)
                return db.rollback(() =>
                  res.json({ success: false, message: "Error logging transaction" })
                );

              db.commit((err) => {
                if (err)
                  return db.rollback(() =>
                    res.json({ success: false, message: "Commit failed" })
                  );
                res.json({ success: true, message: "Transaction successful!" });
              });
            });
          });
        });
      });
    }
  );
});




// -------------------------------------
// APPLY LOAN (with Balance Update + Transaction Log)
// -------------------------------------
app.post("/apply-loan", (req, res) => {
  const { fullName, email, monthlyIncome, loanAmount, loanTenure } = req.body;
  const loanAmt = Number(loanAmount);

  if (isNaN(loanAmt) || loanAmt <= 0)
    return res.json({ success: false, message: "Invalid loan amount" });

  db.query("SELECT * FROM Customer WHERE email = ?", [email], (err, result) => {
    if (err) {
      console.error("Error selecting customer:", err);
      return res.json({ success: false, message: "Database error" });
    }

    if (result.length === 0)
      return res.json({ success: false, message: "Customer not found" });

    const customerId = result[0].customer_id;
    const date = new Date().toISOString().split("T")[0];

    // ✅ Find the user's account
    db.query(
      "SELECT account_number FROM Account WHERE customer_id = ?",
      [customerId],
      (err, accResult) => {
        if (err) {
          console.error("Error selecting account:", err);
          return res.json({ success: false, message: "Error fetching account" });
        }
        if (accResult.length === 0)
          return res.json({ success: false, message: "Account not found" });

        const accountNumber = accResult[0].account_number;

        // ✅ Start MySQL transaction
        db.beginTransaction((err) => {
          if (err) {
            console.error("Error starting transaction:", err);
            return res.json({ success: false, message: "Transaction start error" });
          }

          // Step 1: Insert loan record
          const loanSQL = `
            INSERT INTO Loan (customer_id, branch_id, loan_type, amount, start_date, term_months, interest_rate)
            VALUES (?, 1, 'Personal', ?, ?, ?, 8.0)
          `;
          db.query(loanSQL, [customerId, loanAmt, date, loanTenure], (err) => {
            if (err) {
              console.error("Error inserting loan:", err);
              return db.rollback(() =>
                res.json({ success: false, message: "Error applying for loan" })
              );
            }

            // Step 2: Update balance
            const updateSQL = "UPDATE Account SET balance = balance + ? WHERE account_number = ?";
            db.query(updateSQL, [loanAmt, accountNumber], (err) => {
              if (err) {
                console.error("Error updating balance:", err);
                return db.rollback(() =>
                  res.json({ success: false, message: "Error updating balance" })
                );
              }

              // Step 3: Log transaction
              const txnSQL = `
                INSERT INTO Transactions (to_account, amount, transaction_type, description)
                VALUES (?, ?, 'Loan Credit', 'Loan credited to account')
              `;
              db.query(txnSQL, [accountNumber, loanAmt], (err) => {
                if (err) {
                  console.error("Error inserting transaction:", err);
                  return db.rollback(() =>
                    res.json({ success: false, message: "Error logging transaction" })
                  );
                }

                // Step 4: Commit all
                db.commit((err) => {
                  if (err) {
                    console.error("Commit error:", err);
                    return db.rollback(() =>
                      res.json({ success: false, message: "Commit failed" })
                    );
                  }
                  res.json({
                    success: true,
                    message: `Loan of ₹${loanAmt} sanctioned and credited to your account!`,
                  });
                });
              });
            });
          });
        });
      }
    );
  });
});



// -------------------------------------
// START SERVER
// -------------------------------------
const PORT = process.env.PORT || 4000;
app.listen(PORT, () =>
  console.log(`🚀 Server running at http://localhost:${PORT}`)
);
