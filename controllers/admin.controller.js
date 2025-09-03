const mongoose = require("mongoose");
const logger = require("../utils/logger");
const userModel = require("../models/user.model");
const writerModel = require("../models/writer.model");
const commentModel = require("../models/comment.model");
const postModel = require("../models/post.model");

// user management
const getUsers = async (req, res) => {
    logger.info("Incoming request to get all users by admin");

    const {role, page = 1, limit = 10} = req.query;

    try {
        // pagination
        const pageNumber = parseInt(page, 10) || 1;
        const limitNumber = parseInt(limit, 10) || 10;
        const skip = (pageNumber - 1) * limitNumber;

        let query = {};

        if (role && role.trim() !== "") {
            query.role = role; // only add role if it's non-empty
        }

        logger.debug("Fetching users from db...");
        const users = await userModel
            .find(query)
            .skip(skip)
            .limit(limitNumber)
            .lean();

        // count total for pagination info
        const totalUsers = await userModel.countDocuments(query);

        return res.status(200).json({
            message: users.length ? "Users fetched successfully" : "No users found", 
            success: true, 
            data: users,
            pagination: {
                totalUsers,
                page: pageNumber,
                limit: limitNumber,
                totalPages: Math.ceil(totalUsers / limitNumber)
            }
        });

    } catch (error) {
        logger.error(`Error getting users: ${error.message}`);
        return res.status(500).json({message: "Get users failed", success: false, error: error.message});
    }
}

const getUser = async (req, res) => {
    logger.info("Incoming request to get user by admin");

    const {userId} = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
        logger.warn(`User with ID: ${userId} does not exist.`);
        return res.status(400).json({message: "Invalid user Id", success: false});
    }

    try {
        logger.debug( `Fetch user ${userId} from the db`);
        const user = await userModel.findById(userId);

        if (!user) {
            logger.warn(`User with ID: ${userId} not found`);
            return res.status(404).json({message: "User not found", success: false});
        }

        return res.status(200).json({
            message: "User fetched successfully", 
            success: false, 
            data: user
        });

    } catch (error) {
        logger.error(`Error getting writers: ${error.message}`);
        return res.status(500).json({
            message: "Get Writers failed", 
            success: false, 
            error: error.message
        });
    }
}

const getWriters = async (req, res) => {
    logger.info("Incoming request to get all writers by admin");

    const { page = 1, limit = 10 } = req.query;

    try {
        // Convert query params to numbers
        const pageNumber = parseInt(page, 10) || 1;
        const limitNumber = parseInt(limit, 10) || 10;
        const skip = (pageNumber - 1) * limitNumber;

        // fetch writers with pagination
        logger.debug("Getting writers from the db");
        const getWriters = await writerModel
            .find()
            .skip(skip)
            .limit(limitNumber)
            .lean();

        // Count total writers
        const writers = await writerModel.countDocuments();

        return res.status(200).json({
            message: writers.length ? "Writers fetched successfully" : "No writers found", 
            success: true, 
            data: writers,
            pagination: {
                totalWriters,
                currentPage: pageNumber,
                limit: limitNumber,
                totalPages: Math.ceil(totalWriters / limitNumber),
            }
        });

    } catch (error) {
        logger.error(`Error getting writers: ${error.message}`);
        return res.status(500).json({
            message: "Get Writers failed", 
            success: false, 
            error: error.message
        });
    }
}

const getWriter = async (req, res) => {
    logger.info("Incoming request to get writer by admin");

    const {writerId} = req.params;

    try {
        logger.debug(`Getting writer ${writerId} from the db`);

        const getWriter = await writerModel.findById(writerId).populate("user", "firstName lastName email username").populate("posts");

        if (!getWriter) {
            logger.warn(`Get writer with ID: ${writerId} failed`);
            return res.status(404).json({
                message: "Get writer failed", 
                success: false
            });
        }

        return res.status(200).json({
            message: "Get writer successful", 
            success: true, 
            data: getWriter
        });

    } catch (error) {
        logger.error(`Error getting writer: ${error.message}`);
        return res.status(500).json({
            message: "Get Writer failed", 
            success: false, 
            error: error.message
        });
    }
}

const getPosts = async (req, res) => {
    logger.info("Incoming request to get all posts...")

    const { page = 1, limit = 10 } = req.query;

    try {
        // Convert query params to numbers
        const pageNumber = parseInt(page, 10) || 1;
        const limitNumber = parseInt(limit, 10) || 10;
        const skip = (pageNumber - 1) * limitNumber;

        logger.debug("Getting posts from the db");
        const posts = await postModel
            .find()
            .skip(skip)
            .sort({createdAt: -1})
            .limit(limitNumber)
            .lean()
            .populate({
                path: "comments",
                select: "content -_id",
                populate: {
                    path: "user",
                    select: "firstName lastName -_id"
                }
            });

        // Count total posts
        const totalPosts = await postModel.countDocuments();

        return res.status(200).json({
            message: posts.length ? "Post fetched successfully" : "No posts found", 
            success: true,
            data: posts,
            pagination: {
                totalPosts,
                currentPage: pageNumber,
                limit: limitNumber,
                totalPages: Math.ceil(totalPosts / limitNumber),
            }
        });

    } catch (error) {
        logger.error(`Error getting posts: ${error.message}`);
        return res.status(500).json({message: "Get Posts failed", success: false, error: error.message});
    }
}

const getPost = async (req, res) => {
    logger.info("Incoming request to get all post...");

    const {postId} = req.params;

    const {userId} = req.user;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn(`Post with ID: ${postId} does not exist.`);
        return res.status(400).json({message: "Invalid post Id", success: false});
    }

    try {
        // get post if postId exist
        logger.debug(`Get post for admin ${userId} from the db`);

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
            logger.warn(`Post with ID: ${postId} not found`);
            return res.status(404).json({message: "Post not found", success: false});
        }

        return res.status(200).json({message: "Post fetched successfully", success: true, data: post});

    } catch (error) {
        logger.error(`Error getting post: ${error.message}`);
        return res.status(500).json({message: "Get Post failed", success: false, error: error.message});
    }
}

const updatePost = async (req, res) => {
    logger.info("Incoming request to update post...");

    const {postId} = req.params;

    const updateData = {...req.body};

    // validate postId
    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn("Invalid postId");
        return res.status(400).json({message: "Invalid postId", success: false});
    }

    try {
        logger.debug(`Updating post with ID: ${postId}`);

        // whitelist fields you allow to be updated
        const allowedFields = ["title", "content", "author"];
        Object.keys(updateData).forEach((key) => {
            if (!allowedFields.includes(key)) {
                delete updateData[key];
            }
        })

        // update post
        const updatedPost = await postModel.findByIdAndUpdate(
            postId, 
            {$set: updateData}, 
            {new: true, runValidators: true} // ensures schema validation runs
        ); 

        if (!updatedPost) {
            logger.warn(`Post with ID: ${postId} does not exist`);
            return res.status(404).json({ message: "Post not found", success: false });
        }
        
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

const deletePost = async (req, res) => {
    logger.debug("Incoming request to delete post by admin...");

    const {postId} = req.params;

    const {userId} = req.user;

    // validate postId
    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn("invalid postId");
        return res.status(400).json({message: "Invalid postId", success: false});
    }

    try {
        logger.debug(`Deleting post with ID: ${postId} by admin ${userId}`);

        // get the post
        const post = await postModel.findById(postId);

        if (!post) {
            logger.warn(`Post with ID: ${postId} does not exist`);
            return res.status(404).json({message: "Post not found", success: false});
        }

        // get the writer
        const writer = await writerModel.findOne({user: post.author});

        if (!writer) {
            logger.warn(`Writer with ID: ${post.author} does not exist`);
            return res.status(404).json({message: "Writer does not exist", success: false});
        }

        // check if the post array in writer contains the postId
        if (!writer.posts.includes(postId)) {
            logger.warn(`Post with ID: ${postId} not found in writer post`);
            return res.status(404).json({message: "Writer not associated with post", success: false});
        }

        const deletedPost = await postModel.findByIdAndDelete(postId);

        if (!deletedPost) {
            logger.warn(`Post with ID: ${postId} not found`);
            return res.status(404).json({ message: "Post not found", success: false });
        }

        // remove the postId from writer.posts array
        await writerModel.findByIdAndUpdate(writer._id, {$pull: {posts: postId}}, {new: true});

        // delete comments associated with post
        await commentModel.deleteMany({
            post: postId
        });
        logger.debug(`Post ${postId} and its comment deleted successfully by admin ${userId}`);

        return res.status(200).json({
            message: `Post with ID: ${postId} delete successfully by admin`, 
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

const getPostComments = async (req, res) => {
    const {postId} = req.params;

    const { page = 1, limit = 10 } = req.query;

    logger.warn(`Incoming request to get comments for post with ID: ${postId}`);

    // validate postId
    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn("Invalid postId");
        return res.status(400).json({message: "Invalid postId", success: false});
    }

    try {
        // Convert query params to numbers
        const pageNumber = parseInt(page, 10) || 1;
        const limitNumber = parseInt(limit, 10) || 10;
        const skip = (pageNumber - 1) * limitNumber;

        // check if postId exist in the db
        const post = await postModel.findOne({_id: postId});
        if (!post) {
            logger.warn(`Post with ID: ${postId} does not exist`);
            return res.status(404).json({
                message: "Post not found", 
                success: false
            });
        }

        logger.debug(`Getting comments for post ${postId} from the db`);
        const comments = await commentModel
            .find({post: postId})
            .skip(skip)
            .limit(limitNumber)
            .lean();

        // Count total posts
        const totalComments = await commentModel.countDocuments({post: postId});

        return res.status(200).json({
            message: comments.length ? "Comments fetched successfully" : "No comments found", 
            success: true, 
            data: comments,
            pagination: {
                totalComments,
                currentPage: pageNumber,
                limit: limitNumber,
                totalPages: Math.ceil(totalComments / limitNumber),
            }
        });

    } catch (error) {
        logger.error(`Error fetching comments for Post: ${error.message}`);
        return res.status(500).json({
            message: "Get comments for post failed", 
            success: false, 
            error: error.message
        });
    }
}

const getPostComment = async (req, res) => {
    const {postId, commentId} = req.params;

    logger.warn(`Incoming request to get comment with ID: ${commentId}`);

    // validate postId
    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn("Invalid postId");
        return res.status(400).json({message: "Invalid postId", success: false});
    }

    // validate commentId
    if (!mongoose.Types.ObjectId.isValid(commentId)) {
        logger.warn("Invalid commentId");
        return res.status(400).json({message: "Invalid commentId", success: false});
    }

    try {
        logger.debug(`Get comment with ID: ${commentId} for post ${postId}`);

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
            return res.status(404).json({ 
                message: "Comment not found", 
                success: false 
            });
        }

        return res.status(200).json({
            message: `Comment for post with ID: ${postId} fetched successfully`, 
            success: true,
            data: comment
        });

    } catch (error) {
        logger.error(`Error fetching comment for Post: ${error.message}`);
        return res.status(500).json({
            message: "Get comment for post failed", 
            success: false, 
            error: error.message
        });
    }
}

const deleteComment = async (req, res) => {
    const {postId, commentId} = req.params;

    logger.warn(`Incoming request to get comment with ID: ${commentId}`);

    // validate postId
    if (!mongoose.Types.ObjectId.isValid(postId)) {
        logger.warn("Invalid postId");
        return res.status(400).json({
            message: "Invalid postId", 
            success: false
        });
    }

    // validate commentId
    if (!mongoose.Types.ObjectId.isValid(commentId)) {
        logger.warn("Invalid commentId");
        return res.status(400).json({
            message: "Invalid commentId", 
            success: false
        });
    }

    try {
        logger.debug(`Delete comment with ID: ${commentId}`);
        // get the post
        const post = await postModel.findById(postId);

        if (!post) {
            logger.warn(`Post with ID: ${postId} does not exisit`);
            return res.status(404).json({
                message: "Post does not exist", 
                success: false
            });
        }

        // check if the comment array in post contains the commentId
        if (!post.comments.includes(commentId)) {
            logger.warn(`Comment with ID: ${commentId} is not found in Post: ${postId}`);
            return res.status(404).json({
                message: "Comment not associated with this post.", 
                success: false
            })
        }

        const deletedComment = await commentModel.findByIdAndDelete(commentId);
        if (!deletedComment) {
            logger.warn(`Comment with ID: ${commentId} not found`);
            return res.status(404).json({ 
                message: "Comment not found", 
                success: false 
            });
        }

        // remove the commentId from post.comment array
        await postModel.findByIdAndUpdate(postId, {$pull: {comments: commentId}}, {new: true});

        return res.status(200).json({
            message: `Comment with ID: ${commentId} delete successfully by admin`, 
            success: true
        });

    } catch (error) {
        logger.error(`Error fetching comment: ${error.message}`);
        return res.status(500).json({
            message: "Delete comment failed", 
            success: false, error: 
            error.message
        });
    }
}

module.exports = {getUsers, getUser, getWriters, getWriter, getPosts, getPost, updatePost, deletePost, getPostComments, getPostComment, deleteComment};