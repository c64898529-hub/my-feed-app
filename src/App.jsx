import { useState } from 'react'
import './App.css'

const Icon = ({ name, size = 24, fill = 'none', stroke = 'currentColor' }) => {
  const icons = {
    home: <><path d="M3 10.8 12 3l9 7.8v9.7a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20.5Z"/><path d="M9 21v-7h6v7"/></>,
    search: <><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></>,
    compass: <><circle cx="12" cy="12" r="9"/><path d="m15.8 8.2-2.1 5.5-5.5 2.1 2.1-5.5Z"/></>,
    reels: <><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M3 8.5h18M8.5 3l3 5.5M14 3l3 5.5M10.5 13l4.5 2.5-4.5 2.5Z"/></>,
    message: <><path d="M21 11.5a8.5 8.5 0 0 1-9 8.5 9.5 9.5 0 0 1-3.8-.8L3 21l1.8-5A8.5 8.5 0 1 1 21 11.5Z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01"/></>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>,
    plus: <><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 8v8M8 12h8"/></>,
    bookmark: <path d="M6 3.5A1.5 1.5 0 0 1 7.5 2h9A1.5 1.5 0 0 1 18 3.5V21l-6-4-6 4Z"/>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16"/></>,
    more: <><circle cx="5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none"/></>,
    comment: <path d="M21 11.5a8.5 8.5 0 0 1-9 8.5 9.5 9.5 0 0 1-3.8-.8L3 21l1.8-5A8.5 8.5 0 1 1 21 11.5Z"/>,
    send: <><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>
}

const avatar = (initial, colorA, colorB) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${colorA}"/><stop offset="1" stop-color="${colorB}"/></linearGradient></defs><rect width="120" height="120" rx="60" fill="url(#g)"/><text x="60" y="76" text-anchor="middle" font-family="Arial,sans-serif" font-size="44" font-weight="700" fill="white">${initial}</text></svg>`
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

const stories = [
  ['Your story', avatar('Y', '#fb7185', '#8b5cf6'), true],
  ['maya.arts', avatar('M', '#f97316', '#ec4899')],
  ['alex_travels', avatar('A', '#38bdf8', '#6366f1')],
  ['noah.eats', avatar('N', '#22c55e', '#14b8a6')],
  ['lena.style', avatar('L', '#a855f7', '#ec4899')],
  ['studio7', avatar('S', '#f59e0b', '#ef4444')],
  ['daily.moves', avatar('D', '#10b981', '#0ea5e9')],
]

const posts = [
  {
    id: 1,
    user: 'maya.arts',
    avatar: avatar('M', '#f97316', '#ec4899'),
    location: 'Taj Mahal, Agra',
    image: '/assets/taj.svg',
    likes: 2847,
    caption: 'A morning built for wonder. Some places stay with you long after you leave.',
    comments: 86,
  },
  {
    id: 2,
    user: 'alex_travels',
    avatar: avatar('A', '#38bdf8', '#6366f1'),
    location: 'Amalfi Coast',
    image: '/assets/coast.svg',
    likes: 1932,
    caption: 'Slow afternoons, sea breeze, and nowhere else to be.',
    comments: 42,
  },
]

const suggestions = [
  ['sofia.creates', 'Suggested for you', avatar('S', '#ec4899', '#8b5cf6')],
  ['the.weekend', 'Followed by maya.arts', avatar('W', '#f59e0b', '#ef4444')],
  ['james.outdoors', 'Popular', avatar('J', '#22c55e', '#0ea5e9')],
]

function App() {
  const [active, setActive] = useState('Home')
  const [liked, setLiked] = useState({})
  const [saved, setSaved] = useState({})
  const [followed, setFollowed] = useState({})
  const [comments, setComments] = useState({})

  const navItems = [
    ['Home', 'home'],
    ['Search', 'search'],
    ['Explore', 'compass'],
    ['Reels', 'reels'],
    ['Messages', 'message'],
    ['Notifications', 'heart'],
    ['Create', 'plus'],
  ]

  const submitComment = (event, id) => {
    event.preventDefault()
    if (!comments[id]?.trim()) return
    setComments({ ...comments, [id]: '' })
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">My Feed</div>
        <nav>
          {navItems.map(([label, icon]) => (
            <button key={label} className={active === label ? 'nav-item active' : 'nav-item'} onClick={() => setActive(label)}>
              <Icon name={icon} fill={active === label && icon === 'home' ? 'currentColor' : 'none'} />
              <span>{label}</span>
              {label === 'Messages' && <b className="unread">3</b>}
            </button>
          ))}
        </nav>
        <button className="nav-item threads"><span className="thread-mark">∞</span><span>Threads</span></button>
        <button className="nav-item"><Icon name="menu" /><span>More</span></button>
      </aside>

      <main className="main">
        <header className="mobile-header">
          <div className="brand">My Feed</div>
          <div className="mobile-actions"><Icon name="heart" /><Icon name="message" /></div>
        </header>

        <div className="feed-column">
          <section className="stories" aria-label="Stories">
            {stories.map(([name, image, own]) => (
              <button className="story" key={name}>
                <span className={own ? 'story-ring own' : 'story-ring'}>
                  <img src={image} alt="" />
                  {own && <span className="story-plus">+</span>}
                </span>
                <span className="story-name">{name}</span>
              </button>
            ))}
          </section>

          {posts.map((post) => (
            <article className="post" key={post.id}>
              <header className="post-header">
                <div className="post-user">
                  <img className="avatar" src={post.avatar} alt="" />
                  <div>
                    <div className="username-row"><strong>{post.user}</strong><span className="verified">✓</span><span>•</span><span className="muted">12m</span></div>
                    <span className="location">{post.location}</span>
                  </div>
                </div>
                <button className="icon-button" aria-label="More options"><Icon name="more" /></button>
              </header>

              <div className="post-image-wrap">
                <img className="post-image" src={post.image} alt={`${post.location} travel view`} />
              </div>

              <div className="post-actions">
                <div className="action-left">
                  <button className={liked[post.id] ? 'icon-button liked' : 'icon-button'} aria-label="Like" onClick={() => setLiked({ ...liked, [post.id]: !liked[post.id] })}>
                    <Icon name="heart" size={26} fill={liked[post.id] ? 'currentColor' : 'none'} />
                  </button>
                  <button className="icon-button" aria-label="Comment"><Icon name="comment" size={26} /></button>
                  <button className="icon-button" aria-label="Share"><Icon name="send" size={25} /></button>
                </div>
                <button className="icon-button" aria-label="Save" onClick={() => setSaved({ ...saved, [post.id]: !saved[post.id] })}>
                  <Icon name="bookmark" size={26} fill={saved[post.id] ? 'currentColor' : 'none'} />
                </button>
              </div>

              <div className="post-info">
                <strong>{(post.likes + (liked[post.id] ? 1 : 0)).toLocaleString()} likes</strong>
                <p><strong>{post.user}</strong> {post.caption}</p>
                <button className="comments-link">View all {post.comments} comments</button>
                <form className="comment-form" onSubmit={(event) => submitComment(event, post.id)}>
                  <img src={avatar('Y', '#fb7185', '#8b5cf6')} alt="" />
                  <input
                    value={comments[post.id] || ''}
                    onChange={(event) => setComments({ ...comments, [post.id]: event.target.value })}
                    placeholder="Add a comment..."
                    aria-label="Add a comment"
                  />
                  {comments[post.id]?.trim() && <button type="submit">Post</button>}
                </form>
              </div>
            </article>
          ))}
        </div>

        <aside className="right-panel">
          <div className="account-row">
            <img src={avatar('Y', '#fb7185', '#8b5cf6')} alt="" />
            <div><strong>you</strong><span>My Account</span></div>
            <button>Switch</button>
          </div>
          <div className="suggestion-head"><strong>Suggested for you</strong><button>See All</button></div>
          {suggestions.map(([name, reason, image]) => (
            <div className="suggestion" key={name}>
              <img src={image} alt="" />
              <div><strong>{name}</strong><span>{reason}</span></div>
              <button className={followed[name] ? 'following' : ''} onClick={() => setFollowed({ ...followed, [name]: !followed[name] })}>
                {followed[name] ? 'Following' : 'Follow'}
              </button>
            </div>
          ))}
          <footer>About · Help · Press · API · Jobs · Privacy · Terms<br />Locations · Language · Meta Verified<br /><span>© 2026 MY FEED</span></footer>
        </aside>
      </main>

      <nav className="bottom-nav">
        <button className="active"><Icon name="home" fill="currentColor" /></button>
        <button><Icon name="search" /></button>
        <button><Icon name="plus" /></button>
        <button><Icon name="reels" /></button>
        <button><img src={avatar('Y', '#fb7185', '#8b5cf6')} alt="Profile" /></button>
      </nav>
    </div>
  )
}

export default App
