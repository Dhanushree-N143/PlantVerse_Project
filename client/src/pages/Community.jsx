import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { HeartIcon } from "../components/Icons.jsx";

const initials = (name) => {
  if (/^User_\d+$/.test(name)) return name.replace("User_", "U");
  return name.trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
};

function PostCard({ post, onLike, onDelete }) {
  return (
    <article className="card post-card fade-up">
      <div className="pfp">{initials(post.authorName)}</div>
      <div className="post-body">
        <h3>{post.authorName}</h3>
        <div className="meta">Plant Community member · {new Date(post.createdAt).toLocaleDateString()}</div>
        <p className="content">{post.text}</p>
        <div className="post-actions">
          <button className={`like-btn ${post.liked ? "liked" : ""}`} onClick={() => onLike(post)}>
            <HeartIcon /><span>{post.likes}</span>
          </button>
          {post.mine && <button className="del-btn" onClick={() => onDelete(post)}>Delete</button>}
        </div>
      </div>
    </article>
  );
}

export default function Community() {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();
  const [params] = useSearchParams();
  const mineOnly = params.get("view") === "mine";
  const [posts, setPosts] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [text, setText] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { document.title = "PlantVerse — Community"; }, []);

  const load = useCallback(() => {
    if (mineOnly && !user) { setPosts([]); setLoaded(true); return; }
    api.posts(mineOnly ? "mine" : undefined)
      .then(setPosts)
      .catch((e) => toast(e.message))
      .finally(() => setLoaded(true));
  }, [mineOnly, user, toast]);

  useEffect(() => { if (!authLoading) load(); }, [authLoading, load]);

  async function handleLike(post) {
    if (!user) return toast("Log in to like posts.");
    try {
      const updated = await api.likePost(post.id);
      setPosts((ps) => ps.map((p) => (p.id === post.id ? updated : p)));
    } catch (e) { toast(e.message); }
  }

  async function handleDelete(post) {
    try {
      await api.deletePost(post.id);
      setPosts((ps) => ps.filter((p) => p.id !== post.id));
      toast("Post deleted.");
    } catch (e) { toast(e.message); }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!user) return toast("Log in to post in the community.");
    if (!text.trim()) return setFieldError("Write something before posting.");
    setFieldError("");
    setBusy(true);
    try {
      const post = await api.createPost(text.trim());
      setPosts((ps) => [post, ...ps]);
      setText("");
      toast("Post published to the community!");
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>{mineOnly ? "YOUR POSTS" : "PLANT COMMUNITY"}</h1>
      {mineOnly && (
        <div className="community-filter-banner" style={{ display: "flex" }}>
          <span>Showing only your posts.</span>
          <Link to="/community">View all posts</Link>
        </div>
      )}

      <div className="grid-community">
        <section>
          <div>
            {posts.map((p) => <PostCard key={p.id} post={p} onLike={handleLike} onDelete={handleDelete} />)}
          </div>
          <div className={`empty-state ${loaded && posts.length === 0 ? "show" : ""}`}>
            <h3>{mineOnly ? "No posts yet" : "No posts to show"}</h3>
            <p>{mineOnly
              ? (user ? "You haven't posted anything yet — share your first update." : "Log in to see your posts.")
              : "Be the first to post in the community."}</p>
          </div>
        </section>

        <aside>
          <div className="card compose-card">
            <h3 style={{ marginBottom: ".9rem" }}>Create Post</h3>
            {user ? (
              <form onSubmit={handleSubmit} noValidate>
                <div className={`field ${fieldError ? "invalid" : ""}`}>
                  <label htmlFor="postText">Share your thoughts</label>
                  <textarea id="postText" name="postText" placeholder="What's growing in your world today?"
                            value={text} maxLength={1000} onChange={(e) => setText(e.target.value)} />
                  <p className="error-msg">{fieldError}</p>
                </div>
                <button type="submit" className="btn-primary" style={{ width: "100%" }} disabled={busy}>
                  {busy ? "Posting…" : "Create Post"}
                </button>
              </form>
            ) : (
              <>
                <p style={{ color: "#5c6a54", marginTop: 0 }}>Log in to share updates with the community.</p>
                <Link className="btn-primary" to="/" style={{ display: "block", textAlign: "center" }}>Log in / Register</Link>
              </>
            )}
          </div>

          <div className="card side-card">
            <h3>Upcoming Events</h3>
            <p className="events-empty">No upcoming events…</p>
          </div>
        </aside>
      </div>
    </>
  );
}
