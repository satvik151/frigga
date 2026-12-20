const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const { Category, DEFAULT_CATEGORIES } = require('../models/Category');
const ApiError = require('../utils/ApiError');

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), email: user.email }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

function formatUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
  };
}

async function seedDefaultCategoriesForUser(userId) {
  const docs = DEFAULT_CATEGORIES.map((name) => ({
    name,
    user: userId,
    isDefault: true,
  }));
  await Category.insertMany(docs);
}

async function registerUser({ name, email, password }) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'Email is already registered');
  }

  const user = await User.create({ name, email, password });
  await seedDefaultCategoriesForUser(user._id);

  const token = signToken(user);
  return { token, user: formatUser(user) };
}

async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = signToken(user);
  return { token, user: formatUser(user) };
}

module.exports = {
  registerUser,
  loginUser,
  formatUser,
  seedDefaultCategoriesForUser,
};
