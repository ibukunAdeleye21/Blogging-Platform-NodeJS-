const mongoose = require("mongoose");

const adminSchema = new mongoose.Schema({
    user: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: "user", 
        required: true 
    },
}, {timestamps: true});

const adminModel = mongoose.model("admin", adminSchema);

module.exports = adminModel;