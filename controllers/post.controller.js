const mongoose = require("mongoose");
const postModel = require("../models/post.model");
const writerModel = require("../models/writer.model");
const logger = require("../utils/logger");

const getPosts = async (req, res) => {
    logger.info("Incoming request to get all posts...")

    try {
        const getPosts = await postModel.find();
        return res.status(200).json({message: "Post fetched successfully", posts: getPosts});
    } catch (error) {
        logger.error(`Error getting posts: ${error.message}`);
        return res.status(500).json({message: "Get Posts failed"});
    }
}

const getPost = async (req, res) => {
    logger.info("Incoming request to get all post...");

    const {postId} = req.body;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn(`Post with ID: ${postId} does not exist.`);
        return res.status(400).json({message: "Invalid post Id"});
    }

    try {
        // get post if postId exist
        const getPost = await postModel.findById(postId);
        if (!getPost) {
            logger.warn(`Get post with ID: ${postId} failed`);
            return res.status(404).json({message: "Get post failed"});
        }
        return res.status(200).json({message: "Post fetched successfully", post: getPost});
    } catch (error) {
        logger.error(`Error getting post: ${error.message}`);
        return res.status(500).json({message: "Get Post failed"});
    }
}

module.exports = {getPosts, getPost};