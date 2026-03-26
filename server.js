const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const bodyParser = require("body-parser");
const multer = require("multer");

const Message = require("./models/message");
const User = require("./models/user");

const app = express();
app.use(cors({
  origin: "http://localhost:3000",
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const server = http.createServer(app);
const io = new Server(server);

app.use(bodyParser.json());
app.use(express.static(__dirname));
app.use("/uploads", express.static("uploads"));

mongoose.connect("mongodb://127.0.0.1:27017/chatapp")
.then(() => console.log("MongoDB connected"))
.catch(err => console.log(err));

const storage = multer.diskStorage({
destination:"uploads/",
filename:(req,file,cb)=>{
cb(null, Date.now()+"-"+file.originalname);
}
});

const upload = multer({storage});

app.get("/",(req,res)=>{
res.sendFile(__dirname + "/index.html");
});

app.post("/upload", upload.single("file"), (req,res)=>{
res.json({file:req.file.filename});
});

app.post("/signup", async (req,res)=>{

const {username,password} = req.body;

const hashed = await bcrypt.hash(password,10);

const user = new User({
username,
password:hashed
});

await user.save();

res.json({message:"User created"});
});

app.post("/login", async (req,res)=>{

const {username,password} = req.body;

const user = await User.findOne({username});

if(!user){
return res.json({message:"User not found"});
}

const valid = await bcrypt.compare(password,user.password);

if(!valid){
return res.json({message:"Wrong password"});
}

res.json({message:"Login successful"});
});

let users=[];

io.on("connection",(socket)=>{

users.push(socket.id);

io.emit("userCount", users.length);

socket.on("joinRoom", async (room)=>{

socket.join(room);

const messages = await Message.find({room});

socket.emit("oldMessages",messages);

});

socket.on("chat message", async (data)=>{

const msg = new Message(data);

await msg.save();

io.to(data.room).emit("chat message",data);

});

socket.on("disconnect",()=>{

users = users.filter(id=>id!==socket.id);

io.emit("userCount", users.length);

});

});

server.listen(3000,()=>{
console.log("Server running at http://localhost:3000");
});