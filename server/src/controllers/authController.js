const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/authService');

const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body);
  res.status(201).json(result);
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);
  res.status(200).json(result);
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({ user: authService.formatUser(req.user) });
});

module.exports = { register, login, getMe };
