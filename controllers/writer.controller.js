const mongoose = require("mongoose");
const postModel = require("../models/post.model");
const writerModel = require("../models/writer.model");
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
        const writer = await writerModel.findOne({user: userId});
        if (!writer) {
            logger.warn(`Writer profile not found for user: ${userId}`);
            return res.status(400).json({ message: "Writer profile not found" });
        }
        writer.posts.push(savedPost._id);
        await writer.save();

        return res.status(201).json({message: `Post created with ID: ${savedPost._id} successfully`});
    } catch (error) {
        logger.error(`Error creating Post: ${error.message}`);
        return res.status(500).json({ message: "Create Post failed" });
    }
}

const updatePost = async (req, res) => {
    logger.info("Incoming request to update post...");

    const {postId} = req.params;
    const {postBody} = req.body;

    // validate postId
    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn("invalid postId");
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
        Object.assign(post, postBody);
        const updatedPost = await post.save();
        // const updatePost = await postModel.findByIdAndUpdate(postId, {...postBody}, {new: true});
        return res.status(200).json({message: `Post with ID: ${postId} updated successfully`, post: updatedPost});
    } catch (error) {
        logger.error(`Error updating Post: ${error.message}`);
        return res.status(500).json({ message: "Update Post failed" });
    }
}

const getWriterPosts = async (req, res) => {
    logger.info("Incoming request to get writer post");

    const {userId} = req.user;

    try {
        const getPosts = await postModel.find({author: userId});
        if (!getPosts) {
            logger.warn(`Get writers post failed`);
            return res.status(404).json({message: "Get writers post failed"});
        }
        return res.status(200).json({message: "Writer posts fetched successfully", posts: getPosts});
    } catch (error) {
        logger.error(`Error getting writer posts: ${error.message}`);
        return res.status(500).json({message: "Get Writer Posts failed"});
    }
}

const getWriterPost = async (req, res) => {
    logger.info("Incoming request to get writer post");

    const {userId} = req.user;
    const {postId} = req.params;

    // validate postId
    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn("invalid postId");
        return res.status(400).json({message: "Invalid postId"});
    }

    try {
        const getPost = await postModel.findOne({author: userId, _id: postId});
        if (!getPost) {
            logger.warn(`Get writer post with ID: ${postId} failed`);
            return res.status(404).json({message: "Get writer post failed"});
        }

        return res.status(200).json({message: "Writer post fetched successfully", post: getPost});
    } catch (error) {
        logger.error(`Error getting writer post: ${error.message}`);
        return res.status(500).json({message: "Get Writer Post failed"});
    }
}

const deleteWriterPost = async (req, res) => {
    logger.info("Incoming request to delete writer post...");

    const {postId} = req.params;
    const {userId} = req.user;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn("Invalid postId");
        return res.status(400).json({message: "Invalid postId"});
    }

    try {
        const writer = await writerModel.findOne({user: userId});
        if (!writer) {
            logger.warn(`Writer wiith ID: ${userId} does not exist`);
            return res.status(404).json({message: "Writer not found"});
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

module.exports = {createPost, updatePost, getWriterPosts, getWriterPost, deleteWriterPost, getPosts, getPost};
