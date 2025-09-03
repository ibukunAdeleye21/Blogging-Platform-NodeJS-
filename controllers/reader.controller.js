const mongoose = require("mongoose");
const postModel = require("../models/post.model");
const writerModel = require("../models/writer.model");
const commentModel = require("../models/comment.model");
const logger = require("../utils/logger");

const getPosts = async (req, res) => {
    logger.info("Incoming request to get all posts...")

    const {page = 1, limit = 10} = req.query;

    try {
        // pagination
        const skip = (page - 1) * limit;

        // fetch posts
        const posts = await postModel
            .find()
            .sort({createdAt: -1})
            .skip(skip)
            .limit(Number(limit))
            .lean();

        // count total for pagination info
        const total = await postModel.countDocuments();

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
        return res.status(500).json({message: "Get Posts failed"});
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
        logger.debug(`Get post with ID: ${postId} for user ${userId}`);
        // get post if postId exist
        const post = await postModel.findById(postId)
            .populate({
                path: "comments",
                select: "content -_id",
                populate: {
                    path: "user",
                    select: "firstName lastName -_id"
                }
            });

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

const createComment = async (req, res) => {
    logger.info("Incoming request to create comment...");

    const {content} = req.body;
    const {userId} = req.user;
    const {postId} = req.params;

    // validate the postId
    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn(`Post with ID: ${postId} does not exist.`);

        return res.status(400).json({
            message: "Invalid post Id", 
            success: false
        });
    }

    try {
        // get post if postId is valid
        const post = await postModel.findOne({_id: postId});

        if (!post) {
            logger.warn(`Post with ID: ${postId} not found`);
            return res.status(404).json({
                message: "Post not found", 
                success: false
            });
        }

        // create new comment
        logger.debug(`Create comment for user ${userId}`);

        const newComment = new commentModel({content, user: userId, post: postId});
        const savedComment = await newComment.save();

        // update post table
        logger.debug(`Update post ${postId} with comment ${savedComment._id}`);

        post.comments.push(savedComment._id);
        await post.save();

        return res.status(201).json({
            message: `Comment created with ID: ${savedComment._id} successfully`, 
            success: true
        });

    } catch (error) {
        logger.error(`Error creating comment: ${error.message}`);
        return res.status(500).json({
            message: "Create comment failed", 
            success: false, 
            error: error.message
        });
    }   
}

const updateComment = async (req, res) => {
    logger.warn("Incoming request to update comment...");

    const {postId, commentId} = req.params;
    const {userId} = req.user;
    const {content} = req.body;

    // validate postId 
    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn(`Post with ID: ${postId} does not exist`);
        return res.status(400).json({
            message: "Invalid post Id", 
            success: false
        });
    }

    // validate commentId
    if (!mongoose.Types.ObjectId.isValid(commentId)) {
        logger.warn(`Comment with ID: ${commentId} does not exist`);
        return res.status(400).json({
            message: "Invalid comment Id", 
            success: false
        });
    }

    try {
        logger.debug(`Get comment with ID: ${commentId} from the db`);

        const comment = await commentModel.findOne({_id: commentId});

        if (!comment) {
            logger.warn(`Comment with ID: ${commentId} not found`);
            return res.status(404).json({
                message: "Comment not found", 
                success: false
            });
        }

        // check if comment belongs to post
        if (comment.post.toString() !== postId) {
            logger.warn(`Invalid post: ${postId} for comment: ${commentId}`);
            return res.status(404).json({ 
                message: "Post not found", 
                success: false 
            });
        }

        // ownership check (check if comment belong to logged in user)
        if (comment.user.toString() !== userId) {
            logger.warn(`User ${req.user.userId} tried to update someone else's comment`);
            return res.status(403).json({ 
                message: "Forbidden", 
                success: false 
            });
        }

        // check if more than 10 minutes passed since creation
        const tenMinutes = 10 * 60 * 1000; // 10 minutes in milliseconds
        const now = Date.now();

        if (now - comment.createdAt.getTime() > tenMinutes) {
            logger.warn(`Time out to edit comment with ID: ${commentId}`);
            return res.status(403).json({ 
                message: "You can only edit a comment within 10 minutes of posting.", 
                success: false 
            });
        }
        
        logger.debug(`Successfully updated comment with ID: ${commentId}`);
        comment.content = content;
        await comment.save();

        return res.status(200).json({
            message: "Comment updated successfully", 
            success: true, 
            data: comment
        });

    } catch (error) {
        logger.error(`Error updating comment: ${error.message}`);
        return res.status(500).json({
            message: "Update comment failed", 
            success: false, 
            error: error.message
        });
    }
}

const deleteComment = async (req, res) => {
    logger.debug("Incoming request to delete comment...");

    const {userId} = req.user;
    const {postId, commentId} = req.params;

    // validate postId 
    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn(`Post with ID: ${postId} does not exist`);
        return res.status(400).json({
            message: "Invalid post Id", 
            success: false
        });
    }

    // validate commentId
    if (!mongoose.Types.ObjectId.isValid(commentId)) {
        logger.warn(`Comment with ID: ${commentId} does not exist`);
        return res.status(400).json({
            message: "Invalid comment Id", 
            success: false
        });
    }

    try {
        // get comment
        logger.debug(`Fetch comment with ID: ${commentId} with post ${postId}`);

        const comment = await commentModel.findOne({_id: commentId});

        if (!comment) {
            logger.warn(`Comment with ID: ${commentId} does not exist`);
            return res.status(404).json({
                message: "Comment does not exist", 
                success: false
            });
        }

        // check if comment belongs to post
        if (comment.post.toString() !== postId) {
            logger.warn(`Invalid post: ${postId} for comment: ${commentId}`);
            return res.status(404).json({ 
                message: "Post not found", 
                success: false 
            });
        }

        // ownership check (check if comment belong to logged in user)
        if (comment.user.toString() !== userId) {
            logger.warn(`User ${req.user.userId} tried to delete someone else's comment`);
            return res.status(403).json({ 
                message: "Forbidden", 
                success: false 
            });
        }

        // delete comment
        logger.debug(`Delete comment ${commentId} with post ${postId}`);

        const deletedComment = await commentModel.findByIdAndDelete(comment._id);
        if (!deletedComment) {
            logger.warn(`Comment with ID: ${commentId} not found`);
            return res.status(404).json({ 
                message: "Comment not found", 
                success: false 
            });
        }

        // update post that contains comment
        await postModel.findByIdAndUpdate(postId, {$pull: {comments: commentId}}, {new: true});

        return res.status(200).json({
            message: `Comment with ID: ${commentId} delete successfully by user with ID: ${userId}`, 
            success: true
        });

    } catch (error) {
        logger.error(`Error deleting comment: ${error.message}`);
        return res.status(500).json({
            message: "Delete comment failed", 
            success: false, 
            error: error.message
        });
    }
}

module.exports = {getPosts, getPost, createComment, updateComment, deleteComment};