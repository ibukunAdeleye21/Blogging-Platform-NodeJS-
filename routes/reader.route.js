const express = require("express");
const {getPosts, getPost, createComment, updateComment, deleteComment} = require("../controllers/reader.controller");
const {authentication} = require("../middlewares/auth.middleware");
const route = express.Router();

route.get("/posts", authentication, getPosts);
route.get("/posts/:postId", authentication, getPost);

route.post("/posts/:postId/comments", authentication, createComment);

route.put("/posts/:postId/comments/:commentId", authentication, updateComment);

route.delete("/posts/:postId/comments/:commentId", authentication, deleteComment);

module.exports = route;