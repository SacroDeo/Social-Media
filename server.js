// server.js
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
require("dotenv").config();

const Post = require("./models/Post"); // <-- Ensure models/Post.js exists

const app = express();
const port = process.env.PORT || 5000;

// --- Middleware ---
app.use(
  cors({
    origin: "*", // allow all origins (Live Server, React, etc.)
    methods: ["GET", "POST", "PUT", "DELETE"],
  })
);
app.use(express.json());

// --- Ensure uploads folder exists ---
const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// --- Serve uploaded files ---
app.use("/uploads", express.static(uploadDir));

// --- Multer configuration ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});
const upload = multer({ storage });

// --- MongoDB Connection ---
const mongoUri = process.env.MONGO_URI;
mongoose
  .connect(mongoUri, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

// --- Root Route ---
app.get("/", (req, res) => {
  res.send("🚀 Server is running! Use /api/posts to access the API.");
});

// --- API Endpoints ---

// GET all posts
app.get("/api/posts", async (req, res) => {
  try {
    const posts = await Post.find({});
    res.json(posts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST a new post (with image upload)
app.post("/api/posts", upload.single("image"), async (req, res) => {
  try {
    const { author, caption } = req.body;
    const image = req.file ? `/uploads/${req.file.filename}` : null;

    const newPost = new Post({
      author,
      caption,
      image,
      likes: 0,
      likedBy: [],
      comments: [],
    });

    const savedPost = await newPost.save();
    res.status(201).json(savedPost);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// POST to like/unlike a post
app.post("/api/posts/:id/like", async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    const { userId } = req.body;
    if (!userId)
      return res.status(400).json({ message: "User ID is required" });

    const hasLiked = post.likedBy.includes(userId);
    if (hasLiked) {
      post.likes -= 1;
      post.likedBy.pull(userId);
    } else {
      post.likes += 1;
      post.likedBy.push(userId);
    }

    await post.save();
    res.json(post);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST to add a comment
app.post("/api/posts/:id/comments", async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    const { author, text } = req.body;
    if (!author || !text) {
      return res
        .status(400)
        .json({ message: "Comment author and text are required" });
    }

    post.comments.push({ author, text });
    await post.save();
    res.status(201).json(post.comments[post.comments.length - 1]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// --- Start the server ---
app.listen(port, () => {
  console.log(`🚀 Server running on http://localhost:${port}`);
});
