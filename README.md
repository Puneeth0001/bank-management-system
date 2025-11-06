# 🏦 Bank Management System

A simple full-stack banking application built using **HTML, CSS, JavaScript, Node.js, Express.js, and MySQL**. This project demonstrates secure banking operations such as account creation, authentication, deposits, withdrawals, money transfers, loan management, and transaction tracking.

---

## ✅ Features

* User Registration & Login (with hashed passwords)
* Add Money (Deposit)
* Withdraw Money
* Send Money (Account-to-Account Transfer)
* Account Balance Check
* Transaction History
* Loan Application & Management
* Auto Transaction Logging (using MySQL Trigger)
* Stored Procedure for Account Details
* SQL Function for Loan Interest Calculation

---

## 🛠️ Technologies Used

### Frontend

* HTML5
* CSS3
* JavaScript

### Backend

* Node.js
* Express.js

### Database

* MySQL 8.0
* Triggers, Procedures, Functions


## ⚙️ Setup Instructions

### 1️⃣ Install Dependencies

```bash
npm install
```

### 2️⃣ Import Database

* Open **MySQL Workbench**
* Run the `bank.sql` file

### 3️⃣ Start Server

```bash
node app.js
```

### 4️⃣ Run Frontend

Open `index.html` or start a local server.

---

## 🧪 SQL Components Used

* ✅ Trigger (`after_balance_update`)
* ✅ Stored Procedure (`GetAccountDetails`)
* ✅ Function (`CalculateInterest`)
* ✅ Advanced Queries (Join, Nested Query, Aggregate)

---
