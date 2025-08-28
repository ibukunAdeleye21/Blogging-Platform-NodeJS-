const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
dotenv.config();

const authRoute = require("./routes/auth.route");
const writerRoute = require("./routes/writer.route");
const adminRoute = require("./routes/admin.route");
const readerRoute = require("./routes/reader.route");

const app = express();

app.use(express.json());
app.use(cookieParser());

const Port = process.env.PORT || 7000;

app.use(authRoute);
app.use(writerRoute);
app.use(adminRoute);
app.use(readerRoute);

mongoose.connect(process.env.MONGO_URL)
    .then(() => console.log("connection was successful"))
    .catch(() => console.log("oops something went wrong"));

app.listen(Port, () => {
    console.log(`app is listening on port ${Port}`);
})
