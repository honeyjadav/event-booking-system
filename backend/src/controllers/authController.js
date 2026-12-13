const authService = require("../services/authService");

// Controllers only translate HTTP <-> service calls. No business rules here.
exports.register = async (req, res) => {
  const result = await authService.register(req.body);
  res.status(201).json(result);
};

exports.login = async (req, res) => {
  const result = await authService.login(req.body);
  res.status(200).json(result);
};