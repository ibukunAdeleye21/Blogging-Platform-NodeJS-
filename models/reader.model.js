const mongoose = require("mongoose");

const readerSchema = new mongoose.Schema ({
    user: {
        type: mongoose.Types.ObjectId,
        ref: 'user',
        required: true
    }, 
    bookmarkedPosts: [{ 
        type: mongoose.Schema.Types.ObjectId, 
        ref: "BlogPost" 
    }],
    comments: [{
        type: mongoose.Types.ObjectId,
        ref: 'comment'
    }]
});

const readerModel = mongoose.model("reader", readerSchema);

module.exports = readerModel;