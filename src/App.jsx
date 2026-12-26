import { useEffect, useState } from 'react'
import { api, getConfig, saveConfig, saveSession, getSession, clearSession } from './supabase'
import './App.css'

const avatar = (name = '?') => {
  const letter = name.trim().charAt(0).toUpperCase() || '?'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f97316"/><stop offset="1" stop-color="#c026d3"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(#g)"/><text x="50" y="64" text-anchor="middle" font-family="Arial,sans-serif" font-size="44" font-weight="700" fill="white">${letter.replace(/[&<>"]/g, '')}</text></svg>`
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

const formatDate = (value) => {
  const date = new Date(value)
  const elapsed = Math.max(0, Date.now() - date.getTime())
  if (elapsed < 60_000) return 'now'
  if (elapsed < 3_600_000) return `${Math.floor(elapsed / 60_000)}m`
  if (elapsed < 86_400_000) return `${Math.floor(elapsed / 3_600_000)}h`
  return date.toLocaleDateString()
}

function Icon({ name, size = 23, fill = 'none' }) {
  const paths = {
    home: <><path d="M3 10.8 12 3l9 7.8v9.7a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20.5Z"/><path d="M9 21v-7h6v7"/></>,
    search: <><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>,
    comment: <path d="M21 11.5a8.5 8.5 0 0 1-9 8.5 9.5 9.5 0 0 1-3.8-.8L3 21l1.8-5A8.5 8.5 0 1 1 21 11.5Z"/>,
    plus: <><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 8v8M8 12h8"/></>,
    bookmark: <path d="M6 3.5A1.5 1.5 0 0 1 7.5 2h9A1.5 1.5 0 0 1 18 3.5V21l-6-4-6 4Z"/>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

function App() {
  const [config, setConfig] = useState(getConfig)
  const [session, setSession] = useState(getSession)
  const [page, setPage] = useState(config ? 'auth' : 'setup')
  const [authMode, setAuthMode] = useState('login')
  const [busy, setBusy] = useState(false)
  const [feedLoaded, setFeedLoaded] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [posts, setPosts] = useState([])
  const [people, setPeople] = useState([])
  const [search, setSearch] = useState('')
  const [caption, setCaption] = useState('')
  const [image, setImage] = useState(null)
  const [commentDrafts, setCommentDrafts] = useState({})
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  useEffect(() => {
    if (!config || !session) return
    let active = true
    Promise.all([
      api(config, session, 'GET', '/rest/v1/posts?select=id,user_id,caption,image_url,created_at,profiles(username,avatar_url),likes(user_id),comments(id,body,created_at,user_id,profiles(username))&order=created_at.desc&limit=50'),
      api(config, session, 'GET', `/rest/v1/profiles?select=id,username,avatar_url,bio&id=neq.${encodeURIComponent(session.user.id)}&order=created_at.desc&limit=20`),
      api(config, session, 'GET', `/rest/v1/follows?select=following_id&follower_id=eq.${encodeURIComponent(session.user.id)}`),
    ]).then(([feed, profiles, follows]) => {
      if (!active) return
      const following = new Set(follows.map((row) => row.following_id))
      setPosts(feed.map((post) => ({ ...post, liked: post.likes.some((like) => like.user_id === session.user.id), following: following.has(post.user_id) })))
      setPeople(profiles.map((person) => ({ ...person, following: following.has(person.id) })))
      setError('')
      setFeedLoaded(true)
    }).catch((cause) => {
      if (active) {
        setError(cause.message)
        setFeedLoaded(true)
      }
    })
    return () => { active = false }
  }, [config, session])

  const connectProject = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    const form = new FormData(event.currentTarget)
    const next = {
      url: String(form.get('url') || '').trim().replace(/\/+$/, ''),
      key: String(form.get('key') || '').trim(),
    }
    try {
      const response = await fetch(`${next.url}/auth/v1/health`, { headers: { apikey: next.key } })
      if (!response.ok) throw new Error('Project URL ya public anon key check karein.')
      saveConfig(next)
      setConfig(next)
      setPage('auth')
      setNotice('Supabase project connected. Ab account banayein ya sign in karein.')
    } catch (cause) {
      setError(cause.message || 'Project se connect nahi ho saka.')
    } finally {
      setBusy(false)
    }
  }

  const submitAuth = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (authMode === 'signup') {
        const result = await api(config, null, 'POST', '/auth/v1/signup', {
          email, password, data: { username: username.trim().toLowerCase() },
        })
        if (result.access_token) {
          setSession(saveSession(result))
          setPage('feed')
        } else {
          setNotice('Account bana diya. Email verification ke baad sign in karein.')
          setAuthMode('login')
        }
      } else {
        const result = await api(config, null, 'POST', '/auth/v1/token?grant_type=password', { email, password })
        setSession(saveSession(result))
        setPage('feed')
      }
    } catch (cause) {
      setError(cause.message)
    } finally {
      setBusy(false)
    }
  }

  const toggleLike = async (post) => {
    setError('')
    const liked = !post.liked
    setPosts((current) => current.map((item) => item.id === post.id ? { ...item, liked } : item))
    try {
      if (liked) await api(config, session, 'POST', '/rest/v1/likes', { post_id: post.id, user_id: session.user.id }, { Prefer: 'resolution=ignore-duplicates,return=minimal' })
      else await api(config, session, 'DELETE', `/rest/v1/likes?post_id=eq.${post.id}&user_id=eq.${session.user.id}`)
    } catch (cause) {
      setPosts((current) => current.map((item) => item.id === post.id ? { ...item, liked: post.liked } : item))
      setError(cause.message)
    }
  }

  const addComment = async (event, post) => {
    event.preventDefault()
    const body = (commentDrafts[post.id] || '').trim()
    if (!body) return
    setBusy(true)
    setError('')
    try {
      await api(config, session, 'POST', '/rest/v1/comments?select=id,body,created_at,user_id,profiles(username)', {
        post_id: post.id, user_id: session.user.id, body,
      }, { Prefer: 'return=representation' })
      setCommentDrafts((current) => ({ ...current, [post.id]: '' }))
      const feed = await api(config, session, 'GET', '/rest/v1/posts?select=id,user_id,caption,image_url,created_at,profiles(username,avatar_url),likes(user_id),comments(id,body,created_at,user_id,profiles(username))&order=created_at.desc&limit=50')
      setPosts((current) => feed.map((item) => ({
        ...item,
        liked: item.likes.some((like) => like.user_id === session.user.id),
        following: current.find((postItem) => postItem.user_id === item.user_id)?.following || false,
      })))
    } catch (cause) {
      setError(cause.message)
    } finally {
      setBusy(false)
    }
  }

  const publishPost = async (event) => {
    event.preventDefault()
    if (!image) return setError('Post ke liye photo select karein.')
    if (image.size > 8 * 1024 * 1024) return setError('Photo 8 MB se chhoti honi chahiye.')
    if (!image.type.startsWith('image/')) return setError('Sirf image files upload kar sakte hain.')
    setBusy(true)
    setError('')
    try {
      const suffix = image.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
      const path = `${session.user.id}/${crypto.randomUUID()}.${suffix}`
      await api(config, session, 'POST', `/storage/v1/object/post-images/${path}`, image, { 'Content-Type': image.type, 'x-upsert': 'false' })
      const imageUrl = `${config.url}/storage/v1/object/public/post-images/${path}`
      await api(config, session, 'POST', '/rest/v1/posts', { user_id: session.user.id, caption: caption.trim(), image_url: imageUrl })
      setCaption('')
      setImage(null)
      setPage('feed')
      setFeedLoaded(false)
      setSession({ ...session })
    } catch (cause) {
      setError(cause.message)
    } finally {
      setBusy(false)
    }
  }

  const toggleFollow = async (person) => {
    setError('')
    const following = !person.following
    setPeople((current) => current.map((item) => item.id === person.id ? { ...item, following } : item))
    setPosts((current) => current.map((item) => item.user_id === person.id ? { ...item, following } : item))
    try {
      if (following) await api(config, session, 'POST', '/rest/v1/follows', { follower_id: session.user.id, following_id: person.id }, { Prefer: 'resolution=ignore-duplicates,return=minimal' })
      else await api(config, session, 'DELETE', `/rest/v1/follows?follower_id=eq.${session.user.id}&following_id=eq.${person.id}`)
    } catch (cause) {
      setPeople((current) => current.map((item) => item.id === person.id ? { ...item, following: person.following } : item))
      setPosts((current) => current.map((item) => item.user_id === person.id ? { ...item, following: person.following } : item))
      setError(cause.message)
    }
  }

  const signOut = async () => {
    try {
      await api(config, session, 'POST', '/auth/v1/logout')
    } catch (cause) {
      setError(`Signed out locally; server session could not be revoked: ${cause.message}`)
    } finally {
      clearSession()
      setSession(null)
      setPosts([])
      setPage('auth')
    }
  }

  if (page === 'setup' || !config) {
    return (
      <main className="setup-page">
        <section className="setup-card">
          <div className="brand">My Feed</div>
          <p className="eyebrow">YOUR SPACE, YOUR PEOPLE</p>
          <h1>Connect your cloud database</h1>
          <p className="muted">My Feed ka real login, photos aur posts chalaane ke liye aapka free Supabase project connect karein. Iske bina app demo data use nahi karta.</p>
          <form onSubmit={connectProject} className="stack-form">
            <label>Supabase Project URL<input name="url" type="url" placeholder="https://your-project.supabase.co" required /></label>
            <label>Publishable / anon key<input name="key" type="text" placeholder="sb_publishable_... ya anon key" required /></label>
            <button className="primary-button" disabled={busy}>{busy ? 'Connecting…' : 'Connect project'}</button>
          </form>
          {error && <p className="error-text">{error}</p>}
          <details className="setup-help">
            <summary>Ye details kahan milengi?</summary>
            <ol>
              <li>supabase.com par account bana kar New project kholein.</li>
              <li>Project ke SQL Editor mein My Feed ka database setup SQL chalayein.</li>
              <li>Project Settings → API mein Project URL aur publishable/anon key copy karein.</li>
            </ol>
            <a href="https://github.com/c64898529-hub/my-feed-app/blob/master/supabase/schema.sql" target="_blank" rel="noreferrer">Database setup SQL dekhein</a>
          </details>
          <p className="privacy-note">Sirf public anon key use karein—service role / secret key kabhi paste na karein. Posts par access database policies se protected rahega.</p>
        </section>
      </main>
    )
  }

  if (!session) {
    return (
      <main className="setup-page">
        <section className="setup-card auth-card">
          <div className="brand">My Feed</div>
          <p className="eyebrow">A REAL SOCIAL SPACE</p>
          <h1>{authMode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
          <p className="muted">Apne account se sign in karein aur apni community ke saath share karein.</p>
          <form className="stack-form" onSubmit={submitAuth}>
            {authMode === 'signup' && <label>Username<input value={username} onChange={(event) => setUsername(event.target.value)} minLength="3" maxLength="24" pattern="[A-Za-z0-9_]+" placeholder="your_name" required /></label>}
            <label>Email<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
            <label>Password<input type="password" autoComplete={authMode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} minLength="8" required /></label>
            <button className="primary-button" disabled={busy}>{busy ? 'Please wait…' : authMode === 'login' ? 'Sign in' : 'Create account'}</button>
          </form>
          {error && <p className="error-text">{error}</p>}
          {notice && <p className="success-text">{notice}</p>}
          <p className="switch-auth">{authMode === 'login' ? 'New here?' : 'Already have an account?'} <button onClick={() => { setError(''); setAuthMode(authMode === 'login' ? 'signup' : 'login') }}>{authMode === 'login' ? 'Create account' : 'Sign in'}</button></p>
          <button className="text-button" onClick={() => { clearSession(); setConfig(null); saveConfig(null); setPage('setup') }}>Change Supabase project</button>
        </section>
      </main>
    )
  }

  const currentUser = session.user.user_metadata?.username || session.user.email?.split('@')[0] || 'you'
  const filteredPeople = people.filter((person) => person.username?.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">My Feed</div>
        <nav>
          <button className={`nav-item ${page === 'feed' ? 'active' : ''}`} onClick={() => setPage('feed')}><Icon name="home" /><span>Home</span></button>
          <button className={`nav-item ${page === 'search' ? 'active' : ''}`} onClick={() => setPage('search')}><Icon name="search" /><span>Find people</span></button>
          <button className={`nav-item ${page === 'create' ? 'active' : ''}`} onClick={() => setPage('create')}><Icon name="plus" /><span>Create post</span></button>
        </nav>
        <button className="nav-item account-nav" onClick={signOut}><Icon name="logout" /><span>Sign out</span></button>
      </aside>
      <main className="main">
        <header className="mobile-header">
          <div className="brand">My Feed</div>
          <button className="icon-button" aria-label="Sign out" onClick={signOut}><Icon name="logout" /></button>
        </header>
        <section className="feed-column">
          <div className="feed-title"><div><p className="eyebrow">YOUR COMMUNITY</p><h1>{page === 'search' ? 'Find people' : page === 'create' ? 'New post' : 'Home'}</h1></div><span className="signed-in">@{currentUser}</span></div>
          {notice && <p className="success-text">{notice}</p>}
          {error && <div className="inline-error"><span>{error}</span><button onClick={() => setError('')} aria-label="Dismiss">×</button></div>}

          {page === 'search' && <section className="people-section"><input className="search-input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search usernames" />{filteredPeople.map((person) => <div className="suggestion" key={person.id}><img src={person.avatar_url || avatar(person.username)} alt="" /><div><strong>{person.username}</strong><span>{person.bio || 'My Feed member'}</span></div><button onClick={() => toggleFollow(person)}>{person.following ? 'Following' : 'Follow'}</button></div>)}</section>}

          {page === 'create' && <form className="create-card" onSubmit={publishPost}><label className="upload-area">{image ? image.name : 'Choose a photo'}<input type="file" accept="image/*" onChange={(event) => setImage(event.target.files?.[0] || null)} required /></label>{image && <img className="upload-preview" src={URL.createObjectURL(image)} alt="Selected post preview" />}<label>Caption<textarea value={caption} onChange={(event) => setCaption(event.target.value)} maxLength="2200" placeholder="Write a caption…" /></label><button className="primary-button" disabled={busy}>{busy ? 'Publishing…' : 'Share post'}</button></form>}

          {page === 'feed' && (!feedLoaded ? <p className="empty-state">Loading your feed…</p> : posts.length === 0 ? <div className="empty-state"><div className="empty-icon"><Icon name="home" size={30} /></div><h2>Your feed starts here</h2><p>Follow people or share your first photo with the community.</p><button className="primary-button" onClick={() => setPage('create')}>Create your first post</button></div> : posts.map((post) => {
            const postUser = post.profiles?.username || 'member'
            const postComments = [...(post.comments || [])].sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
            return <article className="post" key={post.id}>
              <header className="post-header"><div className="post-user"><img className="avatar" src={post.profiles?.avatar_url || avatar(postUser)} alt="" /><div><strong>{postUser}</strong><span className="location">{formatDate(post.created_at)}</span></div></div>{post.user_id !== session.user.id && <button className="follow-inline" onClick={() => toggleFollow({ id: post.user_id, following: post.following })}>{post.following ? 'Following' : 'Follow'}</button>}</header>
              <div className="post-image-wrap"><img className="post-image" src={post.image_url} alt={`Photo posted by ${postUser}`} loading="lazy" /></div>
              <div className="post-actions"><div className="action-left"><button className={`icon-button ${post.liked ? 'liked' : ''}`} aria-label={post.liked ? 'Unlike' : 'Like'} onClick={() => toggleLike(post)}><Icon name="heart" size={26} fill={post.liked ? 'currentColor' : 'none'} /></button><button className="icon-button" aria-label="Comments"><Icon name="comment" size={25} /></button></div><span className="like-count">{post.likes.length} likes</span></div>
              {post.caption && <p className="post-caption"><strong>{postUser}</strong> {post.caption}</p>}
              <div className="comments-list">{postComments.slice(-3).map((comment) => <p key={comment.id}><strong>{comment.profiles?.username || 'member'}</strong> {comment.body}</p>)}</div>
              <form className="comment-form" onSubmit={(event) => addComment(event, post)}><input value={commentDrafts[post.id] || ''} onChange={(event) => setCommentDrafts((current) => ({ ...current, [post.id]: event.target.value }))} placeholder="Add a comment…" maxLength="500" /><button disabled={busy || !commentDrafts[post.id]?.trim()}>Post</button></form>
            </article>
          }))}
        </section>
        <aside className="right-panel"><div className="account-row"><img src={avatar(currentUser)} alt="" /><div><strong>@{currentUser}</strong><span>Signed in</span></div><button onClick={signOut}>Sign out</button></div><div className="suggestion-head"><strong>People to follow</strong><button onClick={() => setPage('search')}>Find more</button></div>{people.slice(0, 5).map((person) => <div className="suggestion" key={person.id}><img src={person.avatar_url || avatar(person.username)} alt="" /><div><strong>{person.username}</strong><span>{person.bio || 'My Feed member'}</span></div><button onClick={() => toggleFollow(person)}>{person.following ? 'Following' : 'Follow'}</button></div>)}<p className="privacy-note">Photos and posts belong to this community. Be kind and keep your account secure.</p></aside>
      </main>
      <nav className="bottom-nav"><button onClick={() => setPage('feed')} aria-label="Home"><Icon name="home" /></button><button onClick={() => setPage('search')} aria-label="Find people"><Icon name="search" /></button><button onClick={() => setPage('create')} aria-label="Create post"><Icon name="plus" /></button><button onClick={signOut} aria-label="Sign out"><Icon name="logout" /></button></nav>
    </div>
  )
}

export default App
