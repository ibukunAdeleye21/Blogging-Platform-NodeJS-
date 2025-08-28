const express = require("express");
const {adminAuthorization} = require("../middlewares/auth.middleware");
const {getUsers, getUser, getWriters, getWriter, getPosts, getPost, updatePost, deletePost, getPostComments, getPostComment, deleteComment} = require("../controllers/admin.controller");
const route = express.Router();

route.get("/admin/users", adminAuthorization, getUsers);
route.get("/admin/users/:userId", adminAuthorization, getUser);

route.get("/admin/writers", adminAuthorization, getWriters);
route.get("/admin/writer/:writerId", adminAuthorization, getWriter);

route.get("/admin/posts/:postId", adminAuthorization, getPost);
route.get("/admin/posts", adminAuthorization, getPosts);

route.put("/admin/posts/:postId", adminAuthorization, updatePost);

route.delete("/admin/posts/:postId", adminAuthorization, deletePost);

route.get("/admin/posts/:postId/comments", adminAuthorization, getPostComments);
route.get("/admin/posts/:postId/comments/:commentId", adminAuthorization, getPostComment);

route.delete("/admin/posts/:postId/comments/:commentId", adminAuthorization, deleteComment);

module.exports = route;