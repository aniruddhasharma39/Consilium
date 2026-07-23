import crypto from "crypto";

export const hashPassword = (password) =>
  crypto.createHash("sha256").update(password).digest("hex");

export const generateOTP = () =>
  Math.floor(1000 + Math.random() * 9000).toString();

export const generateSimplePassword = (name) => {
  if (!name) return "consilium123";
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "") // remove spaces & symbols
    + "123"
  );
};
