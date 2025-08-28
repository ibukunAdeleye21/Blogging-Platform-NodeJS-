const mongoose = require("mongoose");
const postModel = require("../models/post.model");
const writerModel = require("../models/writer.model");
const commentModel = require("../models/comment.model");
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

    const {postId} = req.params;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn(`Post with ID: ${postId} does not exist.`);
        return res.status(400).json({message: "Invalid post Id"});
    }

    try {
        // get post if postId exist
        const getPost = await postModel.findById(postId)
            .populate({
                path: "comments",
                select: "content -_id",
                populate: {
                    path: "user",
                    select: "firstName lastName -_id"
                }
            });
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

const createComment = async (req, res) => {
    logger.info("Incoming request to create comment...");

    const {content} = req.body;
    const {userId} = req.user;
    const {postId} = req.params;

    // validate the postId
    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn(`Post with ID: ${postId} does not exist.`);
        return res.status(400).json({message: "Invalid post Id"});
    }

    try {
        const post = await postModel.findOne({_id: postId});
        if (!post) {
            logger.warn(`Post with ID: ${postId} not found`);
            return res.status(404).json({message: "Post not found"});
        }

        // create new comment
        const newComment = new commentModel({content, user: userId, post: postId});
        const savedComment = await newComment.save();

        // update post table
        post.comments.push(savedComment._id);
        await post.save();

        return res.status(201).json({message: `Comment created with ID: ${savedComment._id} successfully`});
    } catch (error) {
        logger.error(`Error creating comment: ${error.message}`);
        return res.status(500).json({message: "Create comment failed"});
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
        return res.status(400).json({message: "Invalid post Id"});
    }

    // validate commentId
    if (!mongoose.Types.ObjectId.isValid(commentId)) {
        logger.warn(`Comment with ID: ${commentId} does not exist`);
        return res.status(400).json({message: "Invalid comment Id"});
    }

    try {
        const comment = await commentModel.findOne({user: userId, post: postId, _id: commentId});
        if (!comment) {
            logger.warn(`Comment with ID: ${commentId} not found`);
            return res.status(404).json({message: "Comment not found"});
        }

        // check if more than 10 minutes passed since creation
        const tenMinutes = 10 * 60 * 1000; // 10 minutes in milliseconds
        const now = Date.now();

        if (now - comment.createdAt.getTime() > tenMinutes) {
            logger.warn(`Time out to edit comment with ID: ${commentId}`);
            return res.status(403).json({ message: "You can only edit a comment within 10 minutes of posting." });
        }
        
        comment.content = content;
        await comment.save();

        return res.status(200).json({message: "Comment updated successfully", comment})
    } catch (error) {
        logger.error(`Error updating comment: ${error.message}`);
        return res.status(500).json({message: "Update comment failed"});
    }
}

const deleteComment = async (req, res) => {
    logger.debug("Incoming request to delete comment...");

    const {userId} = req.user;
    const {postId, commentId} = req.params;

    // validate postId 
    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn(`Post with ID: ${postId} does not exist`);
        return res.status(400).json({message: "Invalid post Id"});
    }

    // validate commentId
    if (!mongoose.Types.ObjectId.isValid(commentId)) {
        logger.warn(`Comment with ID: ${commentId} does not exist`);
        return res.status(400).json({message: "Invalid comment Id"});
    }

    try {
        // get comment
        const comment = await commentModel.findOne({user: userId, post: postId, _id: commentId});
        if (!comment) {
            logger.warn(`Comment with ID: ${commentId} does not exist`);
            return res.status(404).json({message: "Comment does not exist"});
        }

        // delete comment
        const deletedComment = await commentModel.findByIdAndDelete(comment._id);
        if (!deletedComment) {
            logger.warn(`Comment with ID: ${commentId} not found`);
            return res.status(404).json({ message: "Comment not found" });
        }

        // update post that contains comment
        await postModel.findByIdAndUpdate(postId, {$pull: {comments: commentId}}, {new: true});

        return res.status(200).json({message: `Comment with ID: ${commentId} delete successfully by user with ID: ${userId}`});
    } catch (error) {
        logger.error(`Error deleting comment: ${error.message}`);
        return res.status(500).json({message: "Delete comment failed"});
    }
}

module.exports = {getPosts, getPost, createComment, updateComment, deleteComment};