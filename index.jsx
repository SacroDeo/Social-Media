let posts = [];
let currentCommentPostId = null;
const API_URL = "http://localhost:5000";

const commentModalBg = document.getElementById("commentModalBg");
const modalBg = document.getElementById("modalBg");
const addCommentForm = document.getElementById("addCommentForm");
const addPostForm = document.getElementById("addPostForm");
const alertBox = document.getElementById("alertBox");

function showAlert(msg){
    alertBox.textContent = msg;
    alertBox.classList.add("show");
    setTimeout(()=> alertBox.classList.remove("show"), 3000);
}

// Load posts from backend
async function loadPosts(){
    try{
        const res = await fetch(`${API_URL}/api/posts`);
        const data = await res.json();
        posts = data.map(p=>({
            id: p._id,
            author: p.author,
            image: p.image ? `${API_URL}${p.image}` : '',
            caption: p.caption,
            likes: p.likes || 0,
            likedBy: p.likedBy || [],
            comments: p.comments || []
        }));
        renderFeed();
    }catch(err){
        console.error(err);
        showAlert("Failed to load posts!");
    }
}

// Render posts in feed
function renderFeed(){
    const feed = document.getElementById("feed");
    feed.innerHTML = "";
    posts.forEach(post=>{
        const initials = post.author.split(' ').map(w=>w[0].toUpperCase()).join('').slice(0,2);
        const liked = post.likedBy.includes("frontendUser"); // Demo user
        const postDiv = document.createElement("div");
        postDiv.className = "post-card";
        postDiv.innerHTML = `
            <div class="post-author">
                <div class="avatar">${initials}</div>
                <span class="author-name">${escapeHtml(post.author)}</span>
            </div>
            <img src="${escapeHtml(post.image)}" class="post-image" onerror="this.src='https://placehold.co/480x380/232329/fff?text=Image+Error'"/>
            <div class="post-caption">${escapeHtml(post.caption)}</div>
            <div class="post-actions">
                <button class="action-btn like-btn ${liked?'liked':''}" data-id="${post.id}">❤️ <span class="like-count">${post.likes}</span></button>
                <button class="action-btn comment-btn" data-id="${post.id}">💬 <span class="comment-count">${post.comments.length}</span></button>
            </div>
        `;
        feed.appendChild(postDiv);
    });
    document.querySelectorAll('.like-btn').forEach(b=>b.onclick=handleLike);
    document.querySelectorAll('.comment-btn').forEach(b=>b.onclick=handleOpenCommentModal);
}

// Like a post
async function handleLike(e){
    const id = e.currentTarget.dataset.id;
    try{
        await fetch(`${API_URL}/api/posts/${id}/like`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId: "frontendUser" }) // demo user
        });
        await loadPosts();
    }catch(err){
        console.error(err);
        showAlert("Failed to like post!");
    }
}

// Open comment modal
function handleOpenCommentModal(e){
    currentCommentPostId = e.currentTarget.dataset.id;
    renderComments(currentCommentPostId);
    commentModalBg.classList.add("active");
}

// Render comments
function renderComments(postId){
    const post = posts.find(p=>p.id===postId);
    const list = document.getElementById("commentsList");
    list.innerHTML = "";
    if(!post || !post.comments.length) return list.innerHTML='<p style="text-align:center;color:#888;">No comments yet.</p>';
    post.comments.forEach(c=>{
        list.innerHTML += `<div class="comment"><span class="comment-author">${escapeHtml(c.author)}:</span> ${escapeHtml(c.text)}</div>`;
    });
}

// Add new post
addPostForm.addEventListener("submit", async e=>{
    e.preventDefault();
    const username = document.getElementById("usernameInput").value;
    const caption = document.getElementById("captionInput").value;
    const img = document.getElementById("imageInput").files[0];
    if(!img) return showAlert("Select an image!");
    const fd = new FormData();
    fd.append("author", username);
    fd.append("caption", caption);
    fd.append("image", img);
    try{
        const res = await fetch(`${API_URL}/api/posts`, {method:"POST", body:fd});
        if(!res.ok) throw new Error("Failed");
        await loadPosts();
        modalBg.classList.remove("active");
        addPostForm.reset();
        showAlert("Post added!");
    }catch(err){ console.error(err); showAlert("Failed to add post!"); }
});

// Add comment
addCommentForm.addEventListener("submit", async e=>{
    e.preventDefault();
    const author = document.getElementById("commentAuthor").value;
    const text = document.getElementById("commentText").value;
    if(!currentCommentPostId || !author || !text) return;
    try{
        await fetch(`${API_URL}/api/posts/${currentCommentPostId}/comments`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ author, text })
        });
        await loadPosts();
        renderComments(currentCommentPostId);
        addCommentForm.reset();
        showAlert("Comment added!");
    }catch(err){
        console.error(err);
        showAlert("Failed to add comment!");
    }
});

document.getElementById("addBtn").onclick=()=>modalBg.classList.add("active");
document.getElementById("closeModalBtn").onclick=()=>modalBg.classList.remove("active");
document.getElementById("closeCommentModalBtn").onclick=()=>commentModalBg.classList.remove("active");

function escapeHtml(t){ const d=document.createElement('div'); d.textContent=t; return d.innerHTML; }

window.onload = loadPosts;
