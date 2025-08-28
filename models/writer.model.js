const mongoose = require("mongoose");

const writerSchema = new mongoose.Schema ({
    user: {
        type: mongoose.Types.ObjectId,
        ref: 'user',
        required: true
    },
    bio: {
        type: String,
        required: true
    },
    socialLinks: { 
        twitter: String, 
        linkedin: String 
    },
    posts: [{ 
        type: mongoose.Schema.Types.ObjectId, 
        ref: "BlogPost" 
    }]
})

const writerModel = mongoose.model("writer", writerSchema);

module.exports = writerModel;