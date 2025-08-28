const express = require("express");
const {authentication, adminAuthorization, writerAuthorization} = require("../middlewares/auth.middleware");
const {createPost} = require("../controllers/post.controller");
const route = express.Router();

route.post("/post/create-post", writerAuthorization, createPost);

