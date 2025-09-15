const express = require('express');
const app = express();
// const cors = require('cors');
const { default: mongoose } = require('mongoose');
require('dotenv').config()
const path = require("path");
const { Server } = require("socket.io");
const { cacheMessage, getUserHashes } = require('./utils/cache');
// Mongo DB Connections
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
}).then(response=>{
    console.log('MongoDB Connection Succeeded.')
}).catch(error=>{
    console.log('Error in DB connection: ' + error)
});


// Middleware Connections
// app.use(cors())
app.use(express.static(path.resolve("./public")));


// Routes
app.get("/", (req, res) => {
  return res.sendFile("/public/index.html");
});


// Connection
const server = require('http').createServer(app); // <-- renamed from 'http' to 'server'
const io = new Server(server);

// Socket.io
io.on("connection", (socket) => {
  console.log("A user connected:", socket.id);

  // Send user's hashed conversation on connect
  getUserHashes(socket.id).then(hashes => {
    socket.emit('hashes', hashes);
  });

  socket.on("user-message", async (message) => {
    // Cache message with 2 min expiry
    const hash = await cacheMessage(socket.id, message);

    // Emit message to all users
    io.emit("message", message);

    // Update the sender with their latest hashes
    const hashes = await getUserHashes(socket.id);
    socket.emit('hashes', hashes);
  });
});

const PORT = process.env.PORT || 5001;
server.listen(PORT, () => console.log(`Server Started at PORT:${PORT}`));