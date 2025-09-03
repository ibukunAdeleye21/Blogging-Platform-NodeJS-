const mongoose = require("mongoose");
const postModel = require("../models/post.model");
const writerModel = require("../models/writer.model");
const commentModel = require("../models/comment.model");
const logger = require("../utils/logger");

const createPost = async (req, res) => {
    logger.info(`Incoming request to create post by writer`);

    const {userId} = req.user;
    const {...postBody} = req.body;

    try {
        logger.debug("Create a new post in the db...");
        // create a new post
        const newPost = new postModel({author: userId, ...postBody});

        const savedPost = await newPost.save();

        // update writer table
        logger.debug(`Add post ${savedPost._id} to writer ${userId}`);

        const writer = await writerModel.findOne({user: userId});

        if (!writer) {
            logger.warn(`Writer profile not found for user: ${userId}`);
            return res.status(400).json({ 
                message: "Writer profile not found", 
                success: false 
            });
        }
        writer.posts.push(savedPost._id);

        await writer.save();

        return res.status(201).json({
            message: `Post created with ID: ${savedPost._id} successfully`, 
            success: true, 
            data: savedPost
        });

    } catch (error) {
        logger.error(`Error creating Post: ${error.message}`);
        return res.status(500).json({ 
            message: "Create Post failed", 
            success: false, 
            error: error.message 
        });
    }
}

const updatePost = async (req, res) => {
    logger.info("Incoming request to update post...");

    const {postId} = req.params;

    const postBody = {...req.body};

    const {userId} = req.user;

    // validate postId
    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn("invalid postId");
        return res.status(400).json({
            message: "Invalid postId", 
            success: false
        });
    }

    try {
        logger.debug(`Find post ${postId}`);

        const post = await postModel.findById(postId);

        if (!post) {
            logger.warn(`Post with ID: ${postId} does not exist`);
            return res.status(404).json({
                message: "Post not found", 
                success: false
            });
        }

        // ownership check (important!)
        if (post.author.toString() !== userId) {
            logger.warn(`User ${req.user.userId} tried to update someone else's post`);
            return res.status(403).json({ 
                message: "Forbidden", 
                success: false 
            });
        }

        // update post
        logger.debug(`Update post ${postId}`);

        // whitelist fields you allow to be updated
        const allowedFields = ["title", "content"];
        const updateData = Object.fromEntries(
            Object.entries(postBody).filter(([key]) => allowedFields.includes(key))
        );

        Object.assign(post, updateData);

        const updatedPost = await post.save();

        // const updatePost = await postModel.findByIdAndUpdate(postId, {...postBody}, {new: true});
        return res.status(200).json({
            message: `Post with ID: ${postId} updated successfully`, 
            success: true, 
            data: updatedPost
        });

    } catch (error) {
        logger.error(`Error updating Post: ${error.message}`);
        return res.status(500).json({ 
            message: "Update Post failed", 
            success: false, 
            error: error.message 
        });
    }
}

const getWriterPosts = async (req, res) => {
    logger.info("Incoming request to get writer post");

    const {userId} = req.user;

    const {page = 1, limit = 10} = req.query;

    try {
        // pagination
        const skip = (page - 1) * limit;

        // fetch writer posts
        logger.debug(`Fetch posts for writer: ${userId}`);

        const posts = await postModel
            .find({author: userId})
            .sort({createdAt: -1})
            .skip(skip)
            .limit(Number(limit))
            .lean();

        // count total for pagination info
        const total = await postModel.countDocuments({author: userId});

        if (!posts) {
            logger.warn(`Get writers post failed`);
            return res.status(404).json({
                message: "Get writers post failed", 
                success: false
            });
        }

        return res.status(200).json({
            message: posts.length ? "Writer posts fetched successfully" : "No writer posts found", 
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
        logger.error(`Error getting writer posts: ${error.message}`);
        return res.status(500).json({
            message: "Get Writer Posts failed", 
            success: false, 
            error: error.message
        });
    }
}

const getWriterPost = async (req, res) => {
    logger.info("Incoming request to get writer post");

    const {userId} = req.user;
    const {postId} = req.params;

    // validate postId
    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn("invalid postId");
        return res.status(400).json({
            message: "Invalid postId", 
            success: false
        });
    }

    try {
        logger.debug(`Get post: ${postId} for writer: ${userId}`);

        const post = await postModel.findById(postId)
            .populate({
                    path: "comments",
                    select: "content -_id",
                    populate: {
                        path: "user",
                        select: "username email -_id"
                    }
                });;

        if (!post) {
            logger.warn(`Post with ID: ${postId} does not exist`);
            return res.status(404).json({ message: "Post not found", success: false });
        }

        // ownership check
        if (post.author.toString() !== userId) {
            logger.warn(
                `User ${userId} tried to access someone else's post (postId: ${postId}, owner: ${post.author})`
            );
            return res.status(403).json({ message: "Forbidden: Not your post", success: false });
        }

        logger.info(`Post ${postId} successfully fetched for user ${userId}`);

        return res.status(200).json({
            message: "Writer post fetched successfully", 
            success: true,
            data: post
        });

    } catch (error) {
        logger.error(`Error getting writer post: ${error.message}`);
        return res.status(500).json({
            message: "Get Writer Post failed", 
            success: false, 
            error: error.message
        });
    }
}

const deleteWriterPost = async (req, res) => {
    logger.info("Incoming request to delete writer post...");

    const {postId} = req.params;
    const {userId} = req.user;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn("Invalid postId");
        return res.status(400).json({
            message: "Invalid postId", 
            success: false
        });
    }

    try {
        logger.debug(`Fetch writer with ID: ${userId}`);

        const writer = await writerModel.findOne({user: userId});

        if (!writer) {
            logger.warn(`Writer wiith ID: ${userId} does not exist`);
            return res.status(404).json({
                message: "Writer not found", 
                success: false
            });
        }

        // check if the post array in writer contains the postId
        if (!writer.posts.includes(postId)) {
            logger.warn(`Post with ID: ${postId} not found in writer post`);
            return res.status(404).json({
                message: "Writer not associated with post", 
                success: false
            });
        }

        logger.debug(`Delete post with ID: ${postId} for writer: ${userId}`);

        const deletedPost = await postModel.findByIdAndDelete(postId);

        if (!deletedPost) {
            logger.warn(`Post with ID: ${postId} not found`);
            return res.status(404).json({ 
                message: "Post not found", 
                success: false 
            });
        }

        // remove the postId from writer.posts array
        logger.debug(`Remove post: ${postId} from writer: ${userId} post array`);
        await writerModel.findByIdAndUpdate(writer._id, {$pull: {posts: postId}}, {new: true});

        // remove comments
        logger.debug(`Remove comments for post: ${postId} by writer: ${userId}`);
        await commentModel.deleteMany({post: postId});

        logger.debug(`Post ${postId} and its comment deleted successfully by writer ${userId}`);

        return res.status(200).json({
            message: `Post with ID: ${postId} delete successfully by writer`, 
            success: true
        });

    } catch (error) {
        logger.error(`Error deleting Post: ${error.message}`);
        return res.status(500).json({
            message: "Delete Post failed", 
            success: false, 
            error: error.message
        });
    }
}

const getPosts = async (req, res) => {
    logger.info("Incoming request to get all posts...")

    const {page = 1, limit = 10} = req.query;

    const {userId} = req.user;

    try {
        // pagination
        const skip = (page - 1) * limit;

        // fetch posts
        logger.debug(`Getting posts for user: ${userId}`);
        const posts = await postModel
            .find()
            .sort({createdAt: -1})
            .skip(skip)
            .limit(Number(limit))
            .lean();

        // count total for pagination info
        const total = await postModel.countDocuments();

        return res.status(200).json({
            message: "Post fetched successfully", 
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

    const {postId} = req.params;

    const {userId} = req.user;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn(`Post with ID: ${postId} does not exist.`);
        return res.status(400).json({
            message: "Invalid post Id", 
            success: false
        });
    }

    try {
        // get post if postId exist
        logger.debug(`Get post: ${postId} for user: ${userId}`);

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

module.exports = {createPost, updatePost, getWriterPosts, getWriterPost, deleteWriterPost, getPosts, getPost};
