const mongoose = require("mongoose");
const postModel = require("../models/post.model");
const writerModel = require("../models/writer.model");
const logger = require("../utils/logger");

const getPosts = async (req, res) => {
    logger.info("Incoming request to get all posts...");

    const {page = 1, limit = 10} = req.query;

    try {
        // pagination
        const skip = (page - 1) * limit;

        logger.debug("Getting posts...");

        const posts = await postModel
            .find()
            .sort({createdAt: -1})
            .skip(skip)
            .limit(Number(limit))
            .lean();

        // count total for pagination info
        const total = await postModel.countDocuments({user: userId});

        return res.status(200).json({
            message: posts.length ? "Post fetched successfully" : "No posts found", 
            success: true, 
            data: posts,
            pagination: {
                total,
                page: Number(page),
                limit: Number(limit),
                totalPages: Math.ceil(total / limit)
            }
        });

    } catch (error) {
        logger.error(`Error getting posts: ${error.message}`);

        return res.status(500).json({
            message: "Get Posts failed", 
            success: false, 
            error: error.message
        });
    }
}

const getPost = async (req, res) => {
    logger.info("Incoming request to get all post...");

    const {postId} = req.body;

    const {userId} = req.user;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn(`Post with ID: ${postId} does not exist.`);
        return res.status(400).json({message: "Invalid post Id"});
    }

    try {
        logger.debug(`Get post with ID: ${postId} for user ${userId}`);

        // get post if postId exist
        const post = await postModel.findById(postId);

        if (!post) {
            logger.warn(`Get post with ID: ${postId} failed`);
            return res.status(404).json({
                message: "Get post failed", 
                success: false
            });
        }

        return res.status(200).json({
            message: "Post fetched successfully", 
            success: true, 
            data: post
        });

    } catch (error) {
        logger.error(`Error getting post: ${error.message}`);
        return res.status(500).json({
            message: "Get Post failed", 
            success: false, 
            error: error.message
        });
    }
}

module.exports = {getPosts, getPost};