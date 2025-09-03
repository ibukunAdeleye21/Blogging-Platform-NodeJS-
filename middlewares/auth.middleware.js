const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const userModel = require("../models/user.model");
const logger = require("../utils/logger");

const authentication = async (req, res, next) => {
    try {
        const {token} = req.cookies;

        if (!token) {
            logger.warn("No token provided. Please login.");
            return res.status(401).json({
                message: "Please login", 
                success: false
            });
        }

        const {userId, role} = jwt.verify(token, process.env.JWT_SECRET);

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            logger.warn("UserId is not valid");
            return res.status(400).json({ 
                message: "Please provide a valid userId", 
                success: false
            });
        }

        // Check user in DB
        const user = await userModel.findById(userId).populate("_id");
        if (!user) {
            logger.warn("user not found");
            return res.status(401).json({ 
                message: "User not found or not a writer", 
                success: false 
            });
        }

        req.user = {userId, role};
        next();

    } catch (error) {
        logger.warn("Token verification failed");
        return res.status(401).json({ 
            message: "Session expired or token invalid", 
            success: false, 
            error: error.message 
        });
    }
}

const adminAuthorization = async (req, res, next) => {
    try {
        const {token} = req.cookies;

        if (!token) {
            logger.warn("No token provided. Please login.");
            return res.status(401).json({
                message: "Please login", 
                success: false
            });
        }

        const {userId, role} = jwt.verify(token, process.env.JWT_SECRET);

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            logger.warn("UserId is not valid");
            return res.status(400).json({ 
                message: "Please provide a valid userId", 
                success: false 
            });
        }

        if (role !== "admin") {
            logger.warn(`Access denied for non-admin user: ${userId}`);
            return res.status(403).json({
                message: "Forbidden. Admin access required.", 
                success: false
            });
        }

        // Check user in DB
        const user = await userModel.findById(userId).populate("_id role");
        if (!user || user.role != "admin") {
            logger.warn(`User not found or not an admin`);
            return res.status(401).json({ 
                message: "User not found or not an admin", 
                success: false 
            });
        }

        req.user = {userId, role};
        next();

    } catch (error) {
        logger.warn("Token verification failed");
        return res.status(401).json({ 
            message: "Session expired or token invalid", 
            success: false, 
            error: error.message 
        });
    }
}

const writerAuthorization = async (req, res, next) => {
    try {
        const {token} = req.cookies;

        if (!token) {
            logger.warn("No token provided. Please login.");
            return res.status(401).json({
                message: "Please login", 
                success: false
            });
        }

        const {userId, role} = jwt.verify(token, process.env.JWT_SECRET);

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            logger.warn("UserId is not valid");
            return res.status(400).json({ 
                message: "Please provide a valid userId", 
                success: false 
            });
        }

        if (role !== "writer") {
            logger.warn(`Access denied for non-writer user: ${userId}`);
            return res.status(403).json({
                message: "Forbidden. Writer access required.", 
                success: false
            });
        }

        // Check user in DB
        const user = await userModel.findById(userId).populate("_id role");
        if (!user || user.role !== "writer") {
            logger.warn("User not found or not a writer");
            return res.status(401).json({ 
                message: "User not found or not a writer", 
                success: false 
            });
        }

        req.user = {userId, role};
        next();

    } catch (error) {
        logger.warn("Token verification failed");
        return res.status(401).json({ 
            message: "Session expired or token invalid", 
            success: false, 
            error: error.message 
        });
    }
}

module.exports = {authentication, adminAuthorization, writerAuthorization};