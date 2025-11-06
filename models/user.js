const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    accountNumber: String,
    name: String,
    email: String,
    mobile: String,
    dob: Date,
    password: String,
    address: String,
    aadhar: String,
    pan: String,
    nominee: String,
    balance: { type: Number, default: 0 }
});

module.exports = mongoose.model("User", userSchema);
