const crypto = require("crypto");
const bcrypt = require("bcryptjs");

const generateOTP = () => {
  const value = crypto.randomInt(100000, 1000000);
  return String(value);
};

const hashOTP = async (otp) => {
  return bcrypt.hash(String(otp), 10);
};

const compareOTP = async (otp, hashedOtp) => {
  return bcrypt.compare(String(otp), hashedOtp);
};

module.exports = { generateOTP, hashOTP, compareOTP };

