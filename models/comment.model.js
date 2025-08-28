const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema({
    content: {
        type: String,
        required: true
    },
    post: {
        type: mongoose.Types.ObjectId,
        ref: 'post',
        required: true
    },
    user: {
        type: mongoose.Types.ObjectId,
        ref: 'user',
        required: true
    }
}, {timestamps: true});

const commentModel = mongoose.model("comment", commentSchema);

module.exports = commentModel;