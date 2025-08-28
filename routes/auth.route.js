const express = require("express");
const route = express.Router();
const {loginUser, addAdmin, addWriter, addReader} = require("../controllers/auth.controller");
const {adminAuthentication} = require("../middlewares/auth.middleware");

route.post("/auth/login-user", loginUser);
route.post("/auth/add-admin", addAdmin);
route.post("/auth/add-writer", addWriter);
route.post("/auth/add-reader", addReader);

module.exports = route;