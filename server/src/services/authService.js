import { prisma } from "../libs/prisma.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import createError from "http-errors";

//add
const findRefreshToken = async (token) => {
  return prisma.refreshToken.findUnique({
    where: { token },
  });
};

const deleteRefreshToken = async (token) => {
  await prisma.refreshToken.deleteMany({
    where: { token },
  });
};

// REGISTER
export const register = async ({ name, email, password }) => {
  if (!name || !email || !password) {
    throw createError(400, "All fields are required");
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw createError(409, "Email already in use");
  }

  const hash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: { name, email, password: hash },
  });

  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
};

// LOGIN modify
export const login = async ({ body, ipAddress, userAgent }) => {
  const { email, password } = body
  if (!email || !password) {
    throw createError(400, "Email and password are required");
  }

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw createError(401, "Invalid credentials from backend");
  }

  const match = await bcrypt.compare(password, user.password);

  if (!match) {
    throw createError(401, "Invalid credentials2");
  }

  //start here
  const accessToken = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: "1m" })
  const refreshToken = jwt.sign({ id: user.id }, process.env.REFRESH_SECRET, { expiresIn: "15d" })

  const decoded = jwt.decode(refreshToken);

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      token: refreshToken,
      expiresAt: new Date(decoded.exp * 1000),
      ipAddress: ipAddress || "",
      userAgent: userAgent || "",
    },
  });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
    },
  };
};

//add
export const refreshToken = async (oldRefreshToken, ipAddress, userAgent) => {
  console.log("refreshToken", oldRefreshToken)
  if (!oldRefreshToken) {
    throw createError(400, "Refresh token is required");
  }

  const savedToken = await prisma.refreshToken.findUnique({ where: { token: oldRefreshToken }, });
  console.log('savedToken', savedToken)
  if (!savedToken) {
    throw createError(401, "Invalid refresh token");
  }

  if (savedToken.expiresAt < new Date()) {
    await prisma.refreshToken.deleteMany({ where: { token: savedToken.token }, });
    throw createError(401, "Refresh token expired");
  }

  await prisma.refreshToken.deleteMany({ where: { token: savedToken.token }, });

  const accessToken = jwt.sign({ id: savedToken.userId }, process.env.JWT_SECRET, { expiresIn: "1m" })
  const newRefreshToken = jwt.sign({ id: savedToken.userId }, process.env.REFRESH_SECRET, { expiresIn: "15d" })

  const decoded = jwt.decode(newRefreshToken);
  await prisma.refreshToken.create({
    data: {
      userId: savedToken.userId,
      token: newRefreshToken,
      expiresAt: new Date(decoded.exp * 1000),
      ipAddress: ipAddress || "",
      userAgent: userAgent || "",
    },
  });

  return {
    accessToken,
    refreshToken: newRefreshToken,
  };
};

//add
export const logout = async (refreshToken) => {
  if (!refreshToken) {
    throw createError(400, "Refresh token is required");
  }
  await prisma.refreshToken.deleteMany({ where: { token: refreshToken }, });
};