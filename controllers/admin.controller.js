const mongoose = require("mongoose");
const logger = require("../utils/logger");
const userModel = require("../models/user.model");
const writerModel = require("../models/writer.model");
const commentModel = require("../models/comment.model");
const postModel = require("../models/post.model");

// user management
const getUsers = async (req, res) => {
    logger.info("Incoming request to get all users by admin");

    const {role} = req.query;

    try {
        let users;
        if (role) {
            users = await userModel.find({role});
        }
        else {
            users = await userModel.find();
        }
        return res.status(200).json({message: "Users fetched successfully", users: users});
    } catch (error) {
        logger.error(`Error getting users: ${error.message}`);
        return res.status(500).json({message: "Get users failed"});
    }
}

const getUser = async (req, res) => {
    logger.info("Incoming request to get user by admin");

    const {userId} = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
        logger.warn(`User with ID: ${userId} does not exist.`);
        return res.status(400).json({message: "Invalid user Id"});
    }

    try {
        const user = await userModel.findById(userId);
        if (!user) {
            logger.warn(`User with ID: ${userId} not found`);
            return res.status(404).json({message: "User not found"});
        }
        return res.status(200).json({message: "User fetched successfully", user: user});
    } catch (error) {
        logger.error(`Error getting writers: ${error.message}`);
        return res.status(500).json({message: "Get Writers failed"});
    }
}

const getWriters = async (req, res) => {
    logger.info("Incoming request to get all writers by admin");

    try {
        const getWriters = await writerModel.find();
        return res.status(200).json({message: "Writers fetched successfully", writers: getWriters});
    } catch (error) {
        logger.error(`Error getting writers: ${error.message}`);
        return res.status(500).json({message: "Get Writers failed"});
    }
}

const getWriter = async (req, res) => {
    logger.info("Incoming request to get writer by admin");

    const {writerId} = req.params;

    try {
        const getWriter = await writerModel.findById(writerId).populate("user", "firstName lastName email username").populate("posts");
        if (!getWriter) {
            logger.warn(`Get writer with ID: ${writerId} failed`);
            return res.status(404).json({message: "Get writer failed"});
        }
        return res.status(200).json({message: "Get writer successful", writer: getWriter});
    } catch (error) {
        logger.error(`Error getting writer: ${error.message}`);
        return res.status(500).json({message: "Get Writer failed"});
    }
}

const getPosts = async (req, res) => {
    logger.info("Incoming request to get all posts...")

    try {
        const getPosts = await postModel.find()
            .populate({
                path: "comments",
                select: "content -_id",
                populate: {
                    path: "user",
                    select: "firstName lastName -_id"
                }
            });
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
            logger.warn(`Post with ID: ${postId} not found`);
            return res.status(404).json({message: "Post not found"});
        }
        return res.status(200).json({message: "Post fetched successfully", post: getPost});
    } catch (error) {
        logger.error(`Error getting post: ${error.message}`);
        return res.status(500).json({message: "Get Post failed"});
    }
}

const updatePost = async (req, res) => {
    logger.info("Incoming request to update post...");

    const {postId} = req.params;
    const {...postBody} = req.body;
    console.log(req.body);

    // validate postId
    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn("Invalid postId");
        return res.status(400).json({message: "Invalid postId"});
    }

    try {
        logger.debug("Find the post first...");
        const post = await postModel.findById(postId);
        if (!post) {
            logger.warn(`Post with ID: ${postId} does not exist`);
            return res.status(404).json({message: "Post not found"});
        }

        // update post
        const updatedPost = await postModel.findByIdAndUpdate(postId, {...postBody}, {new: true});
        
        return res.status(200).json({message: `Post with ID: ${postId} updated successfully`, post: updatedPost});
    } catch (error) {
        logger.error(`Error updating Post: ${error.message}`);
        return res.status(500).json({ message: "Update Post failed" });
    }
}

const deletePost = async (req, res) => {
    logger.debug("Incoming request to delete post by admin...");

    const {postId} = req.params;

    // validate postId
    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn("invalid postId");
        return res.status(400).json({message: "Invalid postId"});
    }

    try {
        // get the post
        const post = await postModel.findById(postId);
        if (!post) {
            logger.warn(`Post with ID: ${postId} does not exist`);
            return res.status(404).json({message: "Post not found"});
        }

        // get the writer
        const writer = await writerModel.findOne({user: post.author});
        if (!writer) {
            logger.warn(`Writer with ID: ${post.author} does not exist`);
            return res.status(404).json({message: "Writer does not exist"});
        }

        // check if the post array in writer contains the postId
        if (!writer.posts.includes(postId)) {
            logger.warn(`Post with ID: ${postId} not found in writer post`);
            return res.status(404).json({message: "Writer not associated with post"});
        }

        const deletedPost = await postModel.findByIdAndDelete(postId);
        if (!deletedPost) {
            logger.warn(`Post with ID: ${postId} not found`);
            return res.status(404).json({ message: "Post not found" });
        }

        // remove the postId from writer.posts array
        await writerModel.findByIdAndUpdate(writer._id, {$pull: {posts: postId}}, {new: true});

        return res.status(200).json({message: `Post with ID: ${postId} delete successfully by admin`});
    } catch (error) {
        logger.error(`Error deleting Post: ${error.message}`);
        return res.status(500).json({message: "Delete Post failed"});
    }
}

const getPostComments = async (req, res) => {
    const {postId} = req.params;

    logger.warn(`Incoming request to get comments for post with ID: ${postId}`);

    // validate postId
    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn("Invalid postId");
        return res.status(400).json({message: "Invalid postId"});
    }

    try {
        const comments = await commentModel.find({post: postId});
        return res.status(200).json({message: "Comments fetched successfully", comments: comments});
    } catch (error) {
        logger.error(`Error fetching comments for Post: ${error.message}`);
        return res.status(500).json({message: "Get comments for post failed"});
    }
}

const getPostComment = async (req, res) => {
    const {postId, commentId} = req.params;

    logger.warn(`Incoming request to get comment with ID: ${commentId}`);

    // validate postId
    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn("Invalid postId");
        return res.status(400).json({message: "Invalid postId"});
    }

    // validate commentId
    if (!mongoose.Types.ObjectId.isValid(commentId)) {
        logger.warn("Invalid commentId");
        return res.status(400).json({message: "Invalid commentId"});
    }

    try {
        const comment = await commentModel.findOne({_id: commentId, post: postId})
            .populate({
                path: "post",
                select: "title -_id"
            })
            .populate({
                path: "user",
                select: "firstName lastName -_id"
            });
        if (!comment) {
            logger.warn(`Comment with ID: ${commentId} not found`);
            return res.status(404).json({ message: "Comment not found" });
        }
        return res.status(200).json({message: `Comment for post with ID: ${postId} fetched successfully`, comment: comment});
    } catch (error) {
        logger.error(`Error fetching comment for Post: ${error.message}`);
        return res.status(500).json({message: "Get comment for post failed"});
    }
}

const deleteComment = async (req, res) => {
    const {postId, commentId} = req.params;

    logger.warn(`Incoming request to get comment with ID: ${commentId}`);

    // validate postId
    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn("Invalid postId");
        return res.status(400).json({message: "Invalid postId"});
    }

    // validate commentId
    if (!mongoose.Types.ObjectId.isValid(commentId)) {
        logger.warn("Invalid commentId");
        return res.status(400).json({message: "Invalid commentId"});
    }

    try {
        // get the post
        const post = await postModel.findById(postId);
        if (!post) {
            logger.warn(`Post with ID: ${postId} does not exisit`);
            return res.status(404).json({message: "Post does not exist"});
        }

        // check if the comment array in post contains the commentId
        if (!post.comments.includes(commentId)) {
            logger.warn(`Comment with ID: ${commentId} is not found in Post: ${postId}`);
            return res.status(404).json({message: "Comment not associated with this post."})
        }

        const deletedComment = await commentModel.findByIdAndDelete(commentId);
        if (!deletedComment) {
            logger.warn(`Comment with ID: ${commentId} not found`);
            return res.status(404).json({ message: "Comment not found" });
        }

        // remove the commentId from post.comment array
        await postModel.findByIdAndUpdate(postId, {$pull: {comments: commentId}}, {new: true});

        return res.status(200).json({message: `Comment with ID: ${commentId} delete successfully by admin`});
    } catch (error) {
        logger.error(`Error fetching comment: ${error.message}`);
        return res.status(500).json({message: "Delete comment failed"});
    }
}

module.exports = {getUsers, getUser, getWriters, getWriter, getPosts, getPost, updatePost, deletePost, getPostComments, getPostComment, deleteComment};