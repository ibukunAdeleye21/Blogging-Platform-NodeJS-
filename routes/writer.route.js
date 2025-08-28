const express = require("express");
const {createPost, updatePost, getWriterPosts, getWriterPost, deleteWriterPost, getPosts, getPost} = require("../controllers/writer.controller");
const {writerAuthorization} = require("../middlewares/auth.middleware");
const route = express.Router();

route.post("/writers/me/posts", writerAuthorization, createPost);

route.put("/writers/me/posts/:postId", writerAuthorization, updatePost);

route.delete("/writers/me/posts/:postId", writerAuthorization, deleteWriterPost);

route.get("/writers/me/posts", writerAuthorization, getWriterPosts);
route.get("/writers/me/posts/:postId", writerAuthorization, getWriterPost);

route.get("/writers/posts", writerAuthorization, getPosts);
route.get("/writers/posts/:postId", writerAuthorization, getPost);

module.exports = route;