-- =========================================================
-- 🏦 BANK MANAGEMENT SYSTEM (Updated for app.js)
-- =========================================================

-- 1️⃣ Create Database
CREATE DATABASE IF NOT EXISTS bank;
USE bank;

-- =========================================================
-- 2️⃣ BRANCH TABLE
-- =========================================================
CREATE TABLE IF NOT EXISTS Branch (
    branch_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    address VARCHAR(255),
    phone VARCHAR(20)
);

-- Default branch
INSERT INTO Branch (branch_id, name, address, phone)
VALUES (1, 'Main Branch', 'Bengaluru', '080-1234567')
ON DUPLICATE KEY UPDATE name = 'Main Branch';

-- =========================================================
-- 3️⃣ CUSTOMER TABLE
-- =========================================================
CREATE TABLE IF NOT EXISTS Customer (
    customer_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    address VARCHAR(255),
    email VARCHAR(100) UNIQUE NOT NULL,
    date_of_birth DATE,
    id_proof VARCHAR(50),
    phone VARCHAR(20)
);

-- =========================================================
-- 4️⃣ ACCOUNT TABLE
-- =========================================================
CREATE TABLE IF NOT EXISTS Account (
    account_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    branch_id INT DEFAULT 1,
    account_number VARCHAR(20) UNIQUE NOT NULL,
    account_type ENUM('Savings', 'Current', 'Salary', 'Business') DEFAULT 'Savings',
    balance DECIMAL(15,2) DEFAULT 0.00,
    date_opened DATE DEFAULT (CURRENT_DATE),
    status ENUM('Active', 'Closed', 'Dormant') DEFAULT 'Active',
    FOREIGN KEY (customer_id) REFERENCES Customer(customer_id) ON DELETE CASCADE,
    FOREIGN KEY (branch_id) REFERENCES Branch(branch_id)
);

-- =========================================================
-- 5️⃣ AUTHORIZATION TABLE
-- =========================================================
CREATE TABLE IF NOT EXISTS Authorization (
    auth_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    username VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('Customer', 'Employee', 'Manager', 'Admin') DEFAULT 'Customer',
    last_login DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES Customer(customer_id) ON DELETE CASCADE
);

-- =========================================================
-- 6️⃣ LOAN TABLE
-- =========================================================
CREATE TABLE IF NOT EXISTS Loan (
    loan_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    branch_id INT DEFAULT 1,
    loan_type ENUM('Home', 'Vehicle', 'Education', 'Personal', 'Business') DEFAULT 'Personal',
    amount DECIMAL(15,2) NOT NULL,
    start_date DATE DEFAULT (CURRENT_DATE),
    term_months INT,
    interest_rate DECIMAL(5,2) DEFAULT 8.00,
    FOREIGN KEY (customer_id) REFERENCES Customer(customer_id) ON DELETE CASCADE,
    FOREIGN KEY (branch_id) REFERENCES Branch(branch_id)
);

-- =========================================================
-- 7️⃣ TRANSACTION TABLE
-- =========================================================
DROP TABLE IF EXISTS Transactions;

CREATE TABLE IF NOT EXISTS Transactions (
    transaction_id INT AUTO_INCREMENT PRIMARY KEY,
    from_account VARCHAR(20),
    to_account VARCHAR(20),
    amount DECIMAL(15,2) NOT NULL,
    transaction_type ENUM('Deposit', 'Withdrawal', 'Transfer', 'Loan Credit') NOT NULL,
    transaction_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    status ENUM('Success', 'Failed', 'Pending') DEFAULT 'Success',
    description VARCHAR(255),
    FOREIGN KEY (from_account) REFERENCES Account(account_number)
        ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (to_account) REFERENCES Account(account_number)
        ON DELETE SET NULL ON UPDATE CASCADE
);

-- =========================================================
-- 8️⃣ SAMPLE DATA (Optional)
-- =========================================================
INSERT INTO Customer (name, address, email, date_of_birth, id_proof, phone)
VALUES 
('Ravi Kumar', 'Bengaluru', 'ravi@example.com', '2000-05-12', 'Aadhar', '9876543210')
ON DUPLICATE KEY UPDATE name='Ravi Kumar';

-- =========================================================
-- 🔟 TRIGGER: Log every deposit or transfer automatically
-- =========================================================
DELIMITER //
CREATE TRIGGER after_balance_update
AFTER UPDATE ON Account
FOR EACH ROW
BEGIN
  IF NEW.balance <> OLD.balance THEN
    INSERT INTO Transactions (to_account, amount, transaction_type, description)
    VALUES (NEW.account_number, NEW.balance - OLD.balance, 'Deposit', 'Auto logged balance change');
  END IF;
END;
//
DELIMITER ;

-- =========================================================
-- 11️⃣ STORED PROCEDURE: Get full account details by account number
-- =========================================================
DELIMITER //
CREATE PROCEDURE GetAccountDetails(IN accNo VARCHAR(20))
BEGIN
  SELECT c.name, c.email, a.account_number, a.balance, a.account_type
  FROM Customer c
  JOIN Account a ON c.customer_id = a.customer_id
  WHERE a.account_number = accNo;
END;
//
DELIMITER ;

-- =========================================================
-- 12️⃣ FUNCTION: Calculate simple loan interest
-- =========================================================
DELIMITER //
CREATE FUNCTION CalculateInterest(amount DECIMAL(15,2), rate DECIMAL(5,2), months INT)
RETURNS DECIMAL(15,2)
DETERMINISTIC
BEGIN
  DECLARE interest DECIMAL(15,2);
  SET interest = (amount * rate * months) / (12 * 100);
  RETURN interest;
END;
//
DELIMITER ;

-- =========================================================
-- 13️⃣ NESTED QUERY: Customers with balance above average
-- =========================================================
SELECT name, email
FROM Customer
WHERE customer_id IN (
  SELECT customer_id
  FROM Account
  WHERE balance > (SELECT AVG(balance) FROM Account)
);

-- =========================================================
-- 14️⃣ JOIN QUERY: Customer with Account details
-- =========================================================
SELECT c.name, c.email, a.account_number, a.balance, a.account_type
FROM Customer c
JOIN Account a ON c.customer_id = a.customer_id;

-- =========================================================
-- 15️⃣ AGGREGATE QUERY: Total balance by account type
-- =========================================================
SELECT account_type, SUM(balance) AS Total_Balance
FROM Account
GROUP BY account_type;

-- =========================================================
-- 16️⃣ PROCEDURE INVOCATION EXAMPLE
-- =========================================================
CALL GetAccountDetails('ACC1234567890');

-- =========================================================
-- 17️⃣ FUNCTION USAGE EXAMPLE
-- =========================================================
SELECT CalculateInterest(100000, 8.5, 12) AS Yearly_Interest;

-- =========================================================
-- ✅ TEST QUERIES
-- =========================================================
SHOW TABLES;
SELECT * FROM Branch;
SELECT * FROM Transactions;
