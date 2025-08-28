const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const adminModel = require("../models/admin.model");
const userModel = require("../models/user.model");
const writerModel = require("../models/writer.model");
const readerModel = require("../models/reader.model");
const logger = require("../utils/logger");

const loginUser = async (req, res) => {
    logger.info("Incoming request to login a user");
    const {email, password} = req.body;

    // check if email and password are provided
    if (!email || !password) {
        logger.warn("Missing email or password field");
        return res
        .status(400)
        .json({ message: "Email or password is missing. Please provide" });
    }

    try {
        // get user if email exist
        const user = await userModel.findOne({email});

        if (!user) {
            logger.warn("User with provided email not found");
            return res.status(404).json({ message: "Invalid email or password" });
        }

        // compare the password
        const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
        if (!isPasswordValid) {
            logger.warn("Invalid login attempt: password mismatch");
            return res.status(401).json({ message: "Invalid email or password" });
        }

        // create a token
        logger.debug("Creating a token...");
        const token = jwt.sign(
            {name: user.firstName + " " + user.lastName, userId: user._id, role: user.role},
            process.env.JWT_SECRET
        );

        // setting auth cookie
        logger.debug("Setting the cookie...");
        return res.cookie("token", token, {
            maxAge: 1000 * 60 * 60,
            secure: true,
            httpOnly: true
        }).status(200).json({ message: "Login successful" });
    } catch (error) {
        logger.error(`Login failed: ${error.message}`);
        return res.status(500).json({ message: "Login failed. Please try again later." });
    }
}

const addAdmin = async (req, res) => {
    logger.debug("Incoming request to add admin...");
    const body = req.body;

    // trim incoming user details
    body.email?.trim().toLowerCase();
    body.firstName?.trim();
    body.lastName?.trim();
    body.username?.trim();

    const {email, password, username, ...others} = body;

    // check if email and password are provided
    if (!email || !password) {
        logger.warn("Missing email or password in request");
        return res.status(400).json({
            message: "Please provide either of email or password which is missing",
        });
    }

    // check if username exist in the database
    const usernameExist = await userModel.findOne({username});
    if (usernameExist) {
        logger.warn(`Username already exist: ${username}`);
        return res.status(409).json({
            message: "The username exist. Please use another username",
        });
    }

    // check if email exist in the database
    const emailExist = await userModel.findOne({ email });
    if (emailExist) {
        logger.warn(`Email already exists: ${email}`);
        return res.status(409).json({
        message:
            "The email exist. Please use another email or proceed to sign in",
        });
    }

    try {
        // hash the password
        logger.debug("Hashing the password...");
        const salt = await bcrypt.genSalt(10);

        const hashedPassword = await bcrypt.hash(password, salt);

        // create user
        const newUser = new userModel({
            email,
            username,
            passwordHash: hashedPassword,
            role: "admin",
            ...others
        });
        const savedUser = await newUser.save();

        // create user in admin table
        const newAdmin = new adminModel({
            user: savedUser._id
        });

        const savedAdmin = await newAdmin.save();

        logger.info(`Admin created successfully with ID: ${savedUser._id}`);
        return res.status(201).json({ message: "Admin account created successfully" });

    } catch (error) {
        logger.error(`Error creating Admin: ${error.message}`);
        return res.status(500).json({ message: "Create Admin failed" });
    }
}

const addWriter = async (req, res) => {
    logger.debug("Incoming request to add writer...");
    const {email, password, role, username, ...others} = req.body;

    // check if email and password are provided
    if (!email || !password) {
        logger.warn("Missing email or password in request");
        return res.status(400).json({
            message: "Please provide either of email or password which is missing"
        });
    }

    // check if email exist in the database
    const emailExist = await userModel.findOne({ email });
    if (emailExist) {
        logger.warn(`Email already exists: ${email}`);
        return res.status(409).json({
            message: "The email exist. Please use another email or proceed to sign in",
        });
    }

    // check if username exist in the database
    const usernameExist = await userModel.findOne({username});
    if (usernameExist) {
        logger.warn(`Username already exist: ${username}`);
        return res.status(409).json({
            message: "The username exist. Please use another username",
        });
    }

    try {
        // hash the password
        logger.debug("Hashing the password...");
        const salt = await bcrypt.genSalt(10);

        const hashedPassword = await bcrypt.hash(password, salt);

        // create user
        const newUser = new userModel({
            email,
            passwordHash: hashedPassword,
            username,
            role: "writer",
            ...others
        });
        const savedUser = await newUser.save();

        // create user in writer table
        const newWriter = new writerModel({
            user: savedUser._id,
            ...others
        });

        const savedWriter = await newWriter.save();

        logger.info(`Writer created successfully with ID: ${savedUser._id}`);
        return res.status(201).json({ message: "Writer account created successfully" });

    } catch (error) {
        logger.error(`Error creating Writer: ${error.message}`);
        return res.status(500).json({ message: "Create Writer failed" });
    }
}

const addReader = async (req, res) => {
    logger.debug("Incoming request to add reader...");

    const {email, password, role, username, ...others} = req.body;
    const body = req.body;
    console.log(body);

    // check if email and password are provided
    if (!email || !password) {
        logger.warn("Missing email or password in request");
        return res.status(400).json({
            message: "Please provide either of email or password which is missing"
        });
    }

    // check if email exist in the database
    const emailExist = await userModel.findOne({ email });
    if (emailExist) {
        logger.warn(`Email already exists: ${email}`);
        return res.status(409).json({
            message: "The email exist. Please use another email or proceed to sign in",
        });
    }

    // check if username exist in the database
    const usernameExist = await userModel.findOne({username});
    if (usernameExist) {
        logger.warn(`Username already exist: ${username}`);
        return res.status(409).json({
            message: "The username exist. Please use another username",
        });
    }

    try {
        // hash the password
        logger.debug("Hashing the password...");
        const salt = await bcrypt.genSalt(10);

        const hashedPassword = await bcrypt.hash(password, salt);

        // create user
        const newUser = new userModel({
            email,
            username,
            passwordHash: hashedPassword,
            role: "reader",
            ...others
        });
    
        const savedUser = await newUser.save();

        // create user in reader table
        const newReader = new readerModel({
            user: savedUser._id
        });

        const savedReader = await newReader.save();

        logger.info(`Reader created successfully with ID: ${savedUser._id}`);
        return res.status(201).json({ message: "Reader account created successfully" });

    } catch (error) {
        logger.error(`Error creating Reader: ${error.message}`);
        return res.status(500).json({ message: "Create Reader failed" });
    }
}

module.exports = {loginUser, addAdmin, addWriter, addReader};