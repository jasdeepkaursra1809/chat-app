const mongoose = require("mongoose");

const MessageSchema = new mongoose.Schema({

username:String,
message:String,
time:String,
room:String

});

module.exports = mongoose.model("Message",MessageSchema);