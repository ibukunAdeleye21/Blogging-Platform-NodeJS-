const mongoose = require("mongoose");

const postSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    content: {
        type: String,
        required: true
    },
    author: {
        type: mongoose.Types.ObjectId,
        ref: 'user',
        required: true
    },
    comments: [{
        type: mongoose.Types.ObjectId,
        ref: 'comment',
    }]
}, {timestamps: true});

const postModel = mongoose.model("post", postSchema);

module.exports = postModel;