import { useState, useEffect } from 'react'

const GREEN = '#15803d'
const GREEN_LIGHT = '#dcfce7'
const DEFAULT_CATS = ['Poultry', 'Fish', 'Eggs', 'Livestock', 'Grains', 'Feeds']

const DEFAULT_LISTINGS = [
  { id: 1, title: 'Native Chicken - Manok Bisaya', price: 350, location: 'Davao City', category: 'Poultry', img: '', emoji: '🐔', sold: false, phone: '09123456789', payment: ['COD', 'GCash'], seller: 'Juan Dela Cruz' },
  { id: 2, title: 'Fresh Tilapia 1kg', price: 180, location: 'Toril, Davao', category: 'Fish', img: '', emoji: '🐟', sold: false, phone: '09123456789', payment: ['COD'], seller: 'Maria Santos' },
  { id: 3, title: 'Organic Eggs Tray (30pcs)', price: 240, location: 'Mintal, Davao', category: 'Eggs', img: '', emoji: '🥚', sold: false, phone: '09123456789', payment: ['COD', 'GCash'], seller: 'Pedro Reyes' },
  { id: 4, title: 'Goat - Kanding', price: 8500, location: 'Calinan, Davao', category: 'Livestock', img: '', emoji: '🐐', sold: false, phone: '09123456789', payment: ['COD', 'Bank Transfer'], seller: 'Juan Dela Cruz' },
  { id: 5, title: 'Premium Rice - 25kg Sako', price: 1250, location: 'Bunawan, Davao', category: 'Grains', img: '', emoji: '🌾', sold: false, phone: '09123456789', payment: ['COD', 'GCash'], seller: 'Ana Lim' },
  { id: 6, title: 'White Corn - Mais Puti 10kg', price: 450, location: 'Calinan, Davao', category: 'Grains', img: '', emoji: '🌽', sold: false, phone: '09123456789', payment: ['COD'], seller: 'Ana Lim' },
]

export default function App() {
  // --- PERSISTED STATE (4. Save) ---
  const [listings, setListings] = useState(() => JSON.parse(localStorage.getItem('ani_listings') || JSON.stringify(DEFAULT_LISTINGS)))
  const [cats, setCats] = useState(() => JSON.parse(localStorage.getItem('ani_cats') || JSON.stringify(DEFAULT_CATS)))
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('ani_user') || 'null'))
  const [orders, setOrders] = useState(() => JSON.parse(localStorage.getItem('ani_orders') || '[]'))
  const [chats, setChats] = useState(() => JSON.parse(localStorage.getItem('ani_chats') || '[]'))

  useEffect(() => { safeSave('ani_listings', listings) }, [listings])
  useEffect(() => { safeSave('ani_cats', cats) }, [cats])
  useEffect(() => { safeSave('ani_user', user) }, [user])
  useEffect(() => { safeSave('ani_orders', orders) }, [orders])
  useEffect(() => { safeSave('ani_chats', chats) }, [chats])

  const [search, setSearch] = useState('')
  const [activeCat, setActiveCat] = useState('All')
  const [view, setView] = useState('home') // home | orders | chat | me
  const [showForm, setShowForm] = useState(false)
  const [showLogin, setShowLogin] = useState(false)
  const [showCats, setShowCats] = useState(false)
  const [menuId, setMenuId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [activeChat, setActiveChat] = useState(null)
  const [chatText, setChatText] = useState('')
  const [newCat, setNewCat] = useState('')
  const [loginForm, setLoginForm] = useState({ name: '', phone: '', location: 'Davao City' })
  const [form, setForm] = useState({ title: '', price: '', location: '', category: 'Poultry', phone: '', payment: ['COD'], img: '', emoji: '📦' })
  const [editingId, setEditingId] = useState(null)

  // 7. Auto-fill contact/payment from seller profile
  useEffect(() => {
    if (user && !editingId) setForm(f => ({ ...f, phone: user.phone || '', location: user.location || f.location }))
  }, [user, showForm])

  const filtered = listings.filter(l => {
    const mCat = activeCat === 'All' || l.category === activeCat
    const mSearch = (l.title + ' ' + l.location).toLowerCase().includes(search.toLowerCase())
    return mCat && mSearch
  })

  const requireLogin = () => { if (!user) { setShowLogin(true); return false } return true }

  // 2. Photo upload
    // FIX: Compress photo so it fits in storage - no more blank screen
  const onPhoto = (e) => {
    const file = e.target.files[0]; if (!file) return
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const maxSize = 800
      let w = img.width, h = img.height
      if (w > h) { if (w > maxSize) { h = h * maxSize / w; w = maxSize } }
      else { if (h > maxSize) { w = w * maxSize / h; h = maxSize } }
      const canvas = document.createElement('canvas')
      canvas.width = w; canvas.height = h
      canvas.getContext('2d').drawImage(img, 0, 0, w, h)
      // Compress to JPEG 70% - from 4MB -> ~100KB
      const compressed = canvas.toDataURL('image/jpeg', 0.7)
      setForm(f => ({ ...f, img: compressed }))
      URL.revokeObjectURL(url)
    }
    img.src = url
  }

  const safeSave = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)) }
    catch (err) {
      // If still too big, save without photos
      console.warn('Storage full, saving without photos', err)
      const noPhoto = Array.isArray(value) ? value.map(v => ({ ...v, img: '' })) : value
      try { localStorage.setItem(key, JSON.stringify(noPhoto)) } catch (e) {}
      alert('Photo was too big, saved listing without photo to avoid blank screen.')
    }
  }

  const openAdd = () => {
    if (!requireLogin()) return
    setEditingId(null)
    setForm({ title: '', price: '', location: user?.location || '', category: cats[0] || 'Poultry', phone: user?.phone || '', payment: ['COD'], img: '', emoji: '📦' })
    setShowForm(true)
  }

  // 1. Edit + 4. Save
  const openEdit = (item) => {
    setEditingId(item.id)
    setForm({ title: item.title, price: item.price, location: item.location, category: item.category, phone: item.phone || '', payment: item.payment || ['COD'], img: item.img || '', emoji: item.emoji || '📦' })
    setMenuId(null); setShowForm(true)
  }

  const saveListing = () => {
    if (!form.title || !form.price) return alert('Fill title and price')
    if (!form.phone) return alert('Add contact number')
    let updated
    if (editingId) {
      updated = listings.map(l => l.id === editingId ? { ...l, ...form, price: Number(form.price) } : l)
      alert('Listing updated! ✅')
    } else {
      updated = [{ id: Date.now(), ...form, price: Number(form.price), sold: false, seller: user?.name || 'Seller' }, ...listings]
      alert('Listing posted! ✅')
    }
    // FORCE SAVE IMMEDIATELY - don't wait for useEffect
    setListings(updated)
    safeSave('ani_listings', updated)
    setShowForm(false); setEditingId(null)
    // SHOW IT - reset filter so new item is visible
    setActiveCat('All'); setSearch(''); setView('home')
    setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 200)
  }

  const deleteListing = (id, title) => { if (confirm(`Delete "${title}"?`)) setListings(listings.filter(l => l.id !== id)); setMenuId(null) }
  const toggleSold = (id) => { setListings(listings.map(l => l.id === id ? { ...l, sold: !l.sold } : l)); setMenuId(null) }

  // 5. Categories add/remove
  const addCat = () => { if (!newCat.trim()) return; if (cats.includes(newCat.trim())) return alert('Category exists'); setCats([...cats, newCat.trim()]); setNewCat('') }
  const removeCat = (c) => { if (confirm(`Remove category "${c}"? Listings in it will stay but category will be hidden.`)) setCats(cats.filter(x => x !== c)) }

  // 6. Chat / Orders
  const startChat = (item) => {
    if (!requireLogin()) return
    let chat = chats.find(c => c.listingId === item.id)
    if (!chat) { chat = { id: Date.now(), listingId: item.id, title: item.title, seller: item.seller, phone: item.phone, payment: item.payment, messages: [{ from: 'system', text: `You started chat about "${item.title}" - ₱${item.price}` }] }; setChats([chat, ...chats]) }
    setActiveChat(chat.id); setView('chat'); setDetail(null)
  }
  const sendChat = () => {
    if (!chatText.trim() || !activeChat) return
    setChats(chats.map(c => c.id === activeChat ? { ...c, messages: [...c.messages, { from: user?.name || 'Me', text: chatText }] } : c))
    setChatText('')
    setTimeout(() => setChats(prev => prev.map(c => c.id === activeChat ? { ...c, messages: [...c.messages, { from: c.seller, text: 'Hi! Yes available pa. Pwede COD / GCash. Asa location nimo?' }] } : c)), 800)
  }
  const placeOrder = (item) => {
    if (!requireLogin()) return
    setOrders([{ id: Date.now(), ...item, buyer: user.name, date: new Date().toLocaleDateString(), status: 'Pending' }, ...orders])
    alert(`Order placed! ✅\n${item.title} - ₱${item.price}\nSeller will contact you at ${item.phone}`)
    setDetail(null); setView('orders')
  }

  const doLogin = () => {
    if (!loginForm.name || !loginForm.phone) return alert('Fill name and phone')
    setUser(loginForm); setShowLogin(false); alert(`Welcome, ${loginForm.name}! 🌾`)
  }

  const togglePayment = (p) => setForm(f => ({ ...f, payment: f.payment.includes(p) ? f.payment.filter(x => x !== p) : [...f.payment, p] }))

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', background: '#f5f5f5', minHeight: '100vh', paddingBottom: '90px', width: '100%', overflowX: 'hidden' }}>
      <style>{`
        * { box-sizing: border-box; margin: 0; }
        .product-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; padding: 10px; width: 100%; }
        @media (min-width: 768px) { .product-grid { grid-template-columns: repeat(4, 1fr); max-width: 1100px; margin: 0 auto; } .main-wrap{ max-width: 1100px; margin: 0 auto; } }
        .card { background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 1px 4px rgba(0,0,0,0.08); position: relative; }
        .cat-btn { border: none; padding: 7px 14px; border-radius: 20px; font-size: 13px; white-space: nowrap; }
        input, select { font-size: 14px; }
      `}</style>

      {/* HEADER - 8. HARVEST LOGO 🌾 */}
      <div style={{ background: GREEN, padding: '12px 12px 12px', position: 'sticky', top: 0, zIndex: 10, width: '100%' }}>
        <div className="main-wrap">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ color: 'white', fontWeight: '800', fontSize: '20px' }}>🌾 AniMarket</div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <button onClick={() => setShowCats(true)} style={{ background: 'rgba(255,255,255,0.25)', color: 'white', border: 'none', padding: '6px 10px', borderRadius: '20px', fontSize: '12px' }}>✏️ Categories</button>
              <button onClick={() => setView('orders')} style={{ background: 'none', border: 'none', fontSize: '20px' }}>🛒{orders.length > 0 && <span style={{ background: 'red', color: 'white', fontSize: '10px', padding: '2px 6px', borderRadius: '10px', marginLeft: '-4px' }}>{orders.length}</span>}</button>
            </div>
          </div>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Search manok, isda, bugas, mais..." style={{ width: '100%', padding: '11px 14px', borderRadius: '20px', border: 'none', outline: 'none', marginTop: '10px' }} />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px', justifyContent: 'center' }}>
            <button onClick={() => setActiveCat('All')} className="cat-btn" style={{ background: activeCat === 'All' ? 'white' : 'rgba(255,255,255,0.25)', color: activeCat === 'All' ? GREEN : 'white', fontWeight: '800' }}>All</button>
            {cats.map(c => <button key={c} onClick={() => setActiveCat(c)} className="cat-btn" style={{ background: activeCat === c ? 'white' : 'rgba(255,255,255,0.25)', color: activeCat === c ? GREEN : 'white' }}>{c}</button>)}
          </div>
        </div>
      </div>

      {/* HOME */}
      {view === 'home' && (
        <div className="main-wrap" style={{ width: '100%' }}>
          {/* 9. Tractor REMOVED - replaced with clean banner */}
          <div style={{ background: 'white', margin: '10px', padding: '16px', borderRadius: '12px' }}>
            <div style={{ fontWeight: '800', fontSize: '17px' }}>Fresh from Davao Farmers 🌾</div>
            <div style={{ color: '#666', fontSize: '13px', marginTop: '4px' }}>{user ? `Hello, ${user.name}! 👋` : 'Login to sell & chat'} • Direct from farm • COD / GCash</div>
            {!user && <button onClick={() => setShowLogin(true)} style={{ background: GREEN, color: 'white', border: 'none', padding: '8px 14px', borderRadius: '20px', marginTop: '10px', fontWeight: '700' }}>Login / Sign Up →</button>}
          </div>
          <div style={{ padding: '0 10px', fontWeight: '700' }}>🔥 Fresh Today • {filtered.length} listings {activeCat !== 'All' ? `• ${activeCat}` : ''}</div>
          <div className="product-grid">
            {filtered.map(item => (
              <div key={item.id} className="card" style={{ opacity: item.sold ? 0.6 : 1 }}>
                {item.sold && <div style={{ position: 'absolute', top: '10px', left: '10px', background: '#dc2626', color: 'white', padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '800', zIndex: 2 }}>SOLD OUT</div>}
                <button onClick={() => setMenuId(item.id)} style={{ position: 'absolute', top: '6px', right: '6px', background: 'rgba(255,255,255,0.95)', border: 'none', borderRadius: '50%', width: '30px', height: '30px', zIndex: 2, fontSize: '18px' }}>⋮</button>
{menuId === item.id && (
  <div onClick={() => setMenuId(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
    <div onClick={e => e.stopPropagation()} style={{ background: 'white', width: '100%', maxWidth: '320px', borderRadius: '16px', overflow: 'hidden', textAlign: 'center', padding: '8px' }}>
      <div style={{ padding: '12px', fontWeight: '800' }}>{item.title}</div>
      <button onClick={() => openEdit(item)} style={{ display: 'block', width: '100%', padding: '14px', border: 'none', background: 'white', textAlign: 'center', fontSize: '15px', borderTop: '1px solid #eee' }}>✏️ Edit Listing</button>
      <button onClick={() => toggleSold(item.id)} style={{ display: 'block', width: '100%', padding: '14px', border: 'none', background: 'white', textAlign: 'center', fontSize: '15px', borderTop: '1px solid #eee' }}>{item.sold ? '✅ Mark as Available' : '🏷️ Mark as Sold'}</button>
      <button onClick={() => deleteListing(item.id, item.title)} style={{ display: 'block', width: '100%', padding: '14px', border: 'none', background: 'white', textAlign: 'center', fontSize: '15px', color: '#dc2626', borderTop: '1px solid #eee' }}>🗑️ Delete Listing</button>
      <button onClick={() => setMenuId(null)} style={{ display: 'block', width: '100%', padding: '14px', border: 'none', background: '#f3f4f6', textAlign: 'center', fontSize: '15px', fontWeight: '700', marginTop: '8px', borderRadius: '10px' }}>Cancel</button>
    </div>
  </div>
)}
                <div onClick={() => setDetail(item)} style={{ cursor: 'pointer' }}>
                  {item.img ? <img src={item.img} style={{ width: '100%', height: '120px', objectFit: 'cover' }} alt="" /> : <div style={{ background: GREEN_LIGHT, fontSize: '48px', textAlign: 'center', padding: '20px 0' }}>{item.emoji}</div>}
                  <div style={{ padding: '10px' }}>
                    <div style={{ fontSize: '13px', fontWeight: '600', minHeight: '34px', textDecoration: item.sold ? 'line-through' : 'none' }}>{item.title}</div>
                    <div style={{ color: GREEN, fontWeight: '800', fontSize: '16px', marginTop: '6px' }}>₱{item.price.toLocaleString()}</div>
                    <div style={{ color: '#888', fontSize: '12px', marginTop: '2px' }}>📍 {item.location} • {item.category} • 👤 {item.seller}</div>
                    <div style={{ fontSize: '11px', color: GREEN, marginTop: '3px' }}>📞 {item.phone} • 💳 {(item.payment || []).join(' / ')}</div>
                  </div>
                </div>
                <div style={{ padding: '0 10px 10px', display: 'flex', gap: '6px' }}>
                  <button onClick={() => startChat(item)} style={{ flex: 1, background: 'white', color: GREEN, border: `1px solid ${GREEN}`, padding: '9px', borderRadius: '8px', fontWeight: '700', fontSize: '13px' }}>Chat Seller</button>
                  <button onClick={() => placeOrder(item)} disabled={item.sold} style={{ flex: 1, background: item.sold ? '#ccc' : GREEN, color: 'white', border: 'none', padding: '9px', borderRadius: '8px', fontWeight: '700', fontSize: '13px' }}>{item.sold ? 'Sold Out' : 'Buy Now'}</button>
                </div>
              </div>
            ))}
          </div>
          {filtered.length === 0 && <div style={{ textAlign: 'center', padding: '30px', color: '#888' }}>No listings. Be first to post!</div>}
        </div>
      )}

      {/* ORDERS */}
      {view === 'orders' && (
        <div className="main-wrap" style={{ padding: '14px' }}>
          <h3 style={{ marginBottom: '12px' }}>🛒 My Orders ({orders.length})</h3>
          {orders.length === 0 && <div style={{ background: 'white', padding: '30px', borderRadius: '12px', textAlign: 'center', color: '#888' }}>No orders yet.<br />Tap Buy Now on any product.</div>}
          {orders.map(o => (
            <div key={o.id} style={{ background: 'white', padding: '14px', borderRadius: '12px', marginBottom: '10px', display: 'flex', gap: '12px', alignItems: 'center' }}>
              <div style={{ fontSize: '32px' }}>{o.emoji}</div>
              <div style={{ flex: 1 }}><b>{o.title}</b><div style={{ fontSize: '13px', color: '#666' }}>₱{o.price} • {o.status} • {o.date}<br />Seller: {o.seller} • {o.phone}</div></div>
              <button onClick={() => startChat(o)} style={{ background: GREEN, color: 'white', border: 'none', padding: '8px 12px', borderRadius: '8px' }}>Chat</button>
            </div>
          ))}
        </div>
      )}

      {/* CHAT LIST */}
      {view === 'chat' && !activeChat && (
        <div className="main-wrap" style={{ padding: '14px' }}>
          <h3 style={{ marginBottom: '12px' }}>💬 Chats ({chats.length})</h3>
          {chats.length === 0 && <div style={{ background: 'white', padding: '30px', borderRadius: '12px', textAlign: 'center', color: '#888' }}>No chats yet.<br />Tap Chat Seller on any product.</div>}
          {chats.map(c => (
            <div key={c.id} onClick={() => setActiveChat(c.id)} style={{ background: 'white', padding: '14px', borderRadius: '12px', marginBottom: '10px', cursor: 'pointer' }}>
              <b>{c.seller} • {c.title}</b><div style={{ fontSize: '13px', color: '#666' }}>{c.messages[c.messages.length - 1]?.text}</div>
            </div>
          ))}
        </div>
      )}

      {/* CHAT ROOM */}
      {view === 'chat' && activeChat && (() => {
        const c = chats.find(x => x.id === activeChat)
        if (!c) return null
        return (
          <div className="main-wrap" style={{ padding: '14px' }}>
            <button onClick={() => setActiveChat(null)} style={{ background: 'none', border: 'none', fontWeight: '700', marginBottom: '10px' }}>← Back to Chats</button>
            <div style={{ background: 'white', padding: '12px', borderRadius: '12px', marginBottom: '10px' }}><b>{c.seller}</b><div style={{ fontSize: '13px', color: '#666' }}>{c.title} • 📞 {c.phone} • 💳 {(c.payment || []).join(' / ')}</div></div>
            <div style={{ background: 'white', padding: '12px', borderRadius: '12px', minHeight: '300px' }}>
              {c.messages.map((m, i) => (
                <div key={i} style={{ textAlign: m.from === 'system' ? 'center' : m.from === c.seller ? 'left' : 'right', marginBottom: '8px' }}>
                  <span style={{ display: 'inline-block', background: m.from === 'system' ? '#eee' : m.from === c.seller ? '#f1f1f1' : GREEN, color: m.from === c.seller || m.from === 'system' ? '#333' : 'white', padding: '8px 12px', borderRadius: '16px', fontSize: '14px', maxWidth: '80%' }}><b style={{ fontSize: '11px', display: 'block' }}>{m.from}</b>{m.text}</span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
              <input value={chatText} onChange={e => setChatText(e.target.value)} placeholder="Type message..." style={{ flex: 1, padding: '12px', borderRadius: '20px', border: '1px solid #ddd' }} />
              <button onClick={sendChat} style={{ background: GREEN, color: 'white', border: 'none', padding: '12px 18px', borderRadius: '20px', fontWeight: '700' }}>Send</button>
            </div>
          </div>
        )
      })()}

      {/* ME */}
      {view === 'me' && (
        <div className="main-wrap" style={{ padding: '14px' }}>
          <div style={{ background: 'white', padding: '20px', borderRadius: '12px', textAlign: 'center' }}>
            <div style={{ fontSize: '48px' }}>👤</div>
            {user ? (<><h3>{user.name}</h3><div style={{ color: '#666', fontSize: '14px' }}>📞 {user.phone}<br />📍 {user.location}</div>
              <div style={{ display: 'flex', gap: '8px', marginTop: '14px' }}>
                <button onClick={() => setShowLogin(true)} style={{ flex: 1, background: 'white', border: `1px solid ${GREEN}`, color: GREEN, padding: '10px', borderRadius: '10px', fontWeight: '700' }}>Edit Profile</button>
                <button onClick={() => { setUser(null); alert('Logged out') }} style={{ flex: 1, background: '#fee2e2', color: '#dc2626', border: 'none', padding: '10px', borderRadius: '10px', fontWeight: '700' }}>Logout</button>
              </div></>
            ) : (<><p style={{ color: '#666', margin: '10px 0' }}>Login to sell, chat & order</p><button onClick={() => setShowLogin(true)} style={{ background: GREEN, color: 'white', border: 'none', padding: '12px 24px', borderRadius: '10px', fontWeight: '700' }}>Login / Sign Up</button></>)}
          </div>
          <h4 style={{ margin: '16px 0 10px' }}>My Listings ({user ? listings.filter(l => l.seller === user.name).length : 0})</h4>
          {user && listings.filter(l => l.seller === user.name).map(l => (
            <div key={l.id} style={{ background: 'white', padding: '12px', borderRadius: '12px', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div><b>{l.title}</b><div style={{ fontSize: '13px', color: '#666' }}>₱{l.price} • {l.sold ? 'SOLD' : 'Available'}</div></div>
              <div style={{ display: 'flex', gap: '6px' }}><button onClick={() => openEdit(l)} style={{ padding: '8px', borderRadius: '8px', border: `1px solid ${GREEN}`, background: 'white', color: GREEN }}>Edit</button><button onClick={() => deleteListing(l.id, l.title)} style={{ padding: '8px', borderRadius: '8px', border: 'none', background: '#fee2e2', color: '#dc2626' }}>Delete</button></div>
            </div>
          ))}
          <button onClick={() => { if (confirm('Reset all data? This clears listings, orders, chats.')) { localStorage.clear(); window.location.reload() } }} style={{ width: '100%', marginTop: '16px', background: 'none', border: 'none', color: '#999', fontSize: '12px' }}>Reset App Data</button>
        </div>
      )}

      {/* DETAIL MODAL - Contact + Payment */}
      {detail && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 30, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={() => setDetail(null)}>
          <div onClick={e => e.stopPropagation()} style={{ background: 'white', width: '100%', maxWidth: '500px', borderRadius: '20px 20px 0 0', padding: '20px', maxHeight: '85vh', overflowY: 'auto' }}>
            {detail.img ? <img src={detail.img} style={{ width: '100%', height: '220px', objectFit: 'cover', borderRadius: '12px' }} /> : <div style={{ background: GREEN_LIGHT, fontSize: '64px', textAlign: 'center', padding: '30px', borderRadius: '12px' }}>{detail.emoji}</div>}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '12px' }}><h3>{detail.title}</h3><button onClick={() => setDetail(null)} style={{ border: 'none', background: '#eee', borderRadius: '50%', width: '30px', height: '30px' }}>✕</button></div>
            <div style={{ color: GREEN, fontWeight: '800', fontSize: '22px', marginTop: '6px' }}>₱{detail.price.toLocaleString()}</div>
            <div style={{ marginTop: '12px', fontSize: '14px', lineHeight: '1.8' }}>👤 Seller: <b>{detail.seller}</b><br />📞 Contact: <b>{detail.phone}</b><br />📍 Location: {detail.location}<br />🏷️ Category: {detail.category}<br />💳 Payment: <b>{(detail.payment || []).join(' • ')}</b><br />📦 Status: {detail.sold ? 'SOLD OUT' : 'Available'}</div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}><button onClick={() => startChat(detail)} style={{ flex: 1, background: 'white', color: GREEN, border: `1px solid ${GREEN}`, padding: '13px', borderRadius: '10px', fontWeight: '800' }}>Chat Seller</button><button onClick={() => placeOrder(detail)} disabled={detail.sold} style={{ flex: 1, background: detail.sold ? '#ccc' : GREEN, color: 'white', border: 'none', padding: '13px', borderRadius: '10px', fontWeight: '800' }}>{detail.sold ? 'Sold Out' : 'Buy Now'}</button></div>
          </div>
        </div>
      )}

      {/* LOGIN MODAL */}
      {showLogin && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '400px', borderRadius: '16px', padding: '22px' }}>
            <h3>🌾 Login to AniMarket</h3><p style={{ color: '#666', fontSize: '13px', marginTop: '4px' }}>Your name & phone will be used as seller contact + payment details.</p>
            <input placeholder="Full Name *" value={loginForm.name} onChange={e => setLoginForm({ ...loginForm, name: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '14px', borderRadius: '10px', border: '1px solid #ddd' }} />
            <input placeholder="Phone - e.g. 09123456789 *" value={loginForm.phone} onChange={e => setLoginForm({ ...loginForm, phone: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '10px', borderRadius: '10px', border: '1px solid #ddd' }} />
            <input placeholder="Location" value={loginForm.location} onChange={e => setLoginForm({ ...loginForm, location: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '10px', borderRadius: '10px', border: '1px solid #ddd' }} />
            <button onClick={doLogin} style={{ width: '100%', background: GREEN, color: 'white', border: 'none', padding: '13px', borderRadius: '10px', marginTop: '14px', fontWeight: '800' }}>Login / Continue →</button>
            <button onClick={() => setShowLogin(false)} style={{ width: '100%', background: 'none', border: 'none', padding: '10px', marginTop: '6px', color: '#888' }}>Cancel</button>
          </div>
        </div>
      )}

      {/* CATEGORIES MANAGER */}
      {showCats && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 40, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '500px', borderRadius: '20px 20px 0 0', padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><b style={{ fontSize: '18px' }}>Manage Categories</b><button onClick={() => setShowCats(false)} style={{ border: 'none', background: '#eee', borderRadius: '50%', width: '30px', height: '30px' }}>✕</button></div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '14px' }}><input value={newCat} onChange={e => setNewCat(e.target.value)} placeholder="New category - e.g. Vegetables" style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #ddd' }} /><button onClick={addCat} style={{ background: GREEN, color: 'white', border: 'none', padding: '12px 16px', borderRadius: '10px', fontWeight: '700' }}>Add</button></div>
            <div style={{ marginTop: '14px' }}>{cats.map(c => (
              <div key={c} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', borderBottom: '1px solid #eee' }}><span>🏷️ {c}</span><button onClick={() => removeCat(c)} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '6px 12px', borderRadius: '8px' }}>Remove</button></div>
            ))}</div>
          </div>
        </div>
      )}

      {/* POST / EDIT FORM - 7. Contact + Payment */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 40, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '500px', borderRadius: '20px 20px 0 0', padding: '20px', maxHeight: '92vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><b style={{ fontSize: '18px' }}>{editingId ? '✏️ Edit Listing' : 'Sell Your Product'}</b><button onClick={() => setShowForm(false)} style={{ border: 'none', background: '#eee', borderRadius: '50%', width: '30px', height: '30px' }}>✕</button></div>
            {/* 2. PHOTO UPLOAD */}
            <label style={{ display: 'block', marginTop: '14px', background: '#f8fafc', border: '2px dashed #ccc', borderRadius: '12px', padding: '14px', textAlign: 'center', cursor: 'pointer' }}>
              {form.img ? <img src={form.img} style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '10px' }} /> : <div style={{ fontSize: '32px' }}>📷</div>}
              <div style={{ fontSize: '13px', color: '#666', marginTop: '6px' }}>{form.img ? 'Tap to change photo' : 'Tap to Upload Photo (Camera / Gallery)'}</div>
              <input type="file" accept="image/*" onChange={onPhoto} style={{ display: 'none' }} />
            </label>
            <input placeholder="Product name *" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '10px', borderRadius: '10px', border: '1px solid #ddd' }} />
            <input placeholder="Price in ₱ *" type="number" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '10px', borderRadius: '10px', border: '1px solid #ddd' }} />
            <input placeholder="Location" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '10px', borderRadius: '10px', border: '1px solid #ddd' }} />
            <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '10px', borderRadius: '10px', border: '1px solid #ddd' }}>{cats.map(c => <option key={c}>{c}</option>)}</select>
            {/* 7. CONTACT + PAYMENT */}
            <div style={{ fontWeight: '700', fontSize: '14px', marginTop: '16px' }}>📞 Contact Details (from your profile)</div>
            <input placeholder="Contact Number - e.g. 09123456789 *" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '8px', borderRadius: '10px', border: '1px solid #ddd' }} />
            <div style={{ fontWeight: '700', fontSize: '14px', marginTop: '14px' }}>💳 Payment Options</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
              {['COD', 'GCash', 'Bank Transfer', 'Cash on Pickup'].map(p => (
                <button key={p} type="button" onClick={() => togglePayment(p)} style={{ padding: '8px 14px', borderRadius: '20px', border: form.payment.includes(p) ? `2px solid ${GREEN}` : '1px solid #ddd', background: form.payment.includes(p) ? GREEN_LIGHT : 'white', fontWeight: form.payment.includes(p) ? '700' : '400' }}>{form.payment.includes(p) ? '✓ ' : ''}{p}</button>
              ))}
            </div>
            <button onClick={saveListing} style={{ width: '100%', background: GREEN, color: 'white', border: 'none', padding: '14px', borderRadius: '10px', marginTop: '16px', fontWeight: '800', fontSize: '16px' }}>{editingId ? 'Save Changes →' : 'Post Listing →'}</button>
          </div>
        </div>
      )}

      {/* BOTTOM NAV - 6. All working */}
      <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: 'white', display: 'flex', justifyContent: 'space-around', alignItems: 'center', padding: '10px 0 14px', borderTop: '1px solid #eee', zIndex: 15, width: '100%' }}>
        <button onClick={() => { setView('home'); setActiveCat('All'); setActiveChat(null); window.scrollTo({ top: 0, behavior: 'smooth' }) }} style={{ background: 'none', border: 'none', fontSize: '12px', color: view === 'home' ? GREEN : '#333', fontWeight: view === 'home' ? '800' : '400' }}>🏠<br />Home</button>
        <button onClick={() => setView('orders')} style={{ background: 'none', border: 'none', fontSize: '12px', color: view === 'orders' ? GREEN : '#333', fontWeight: view === 'orders' ? '800' : '400' }}>🛒<br />Orders {orders.length > 0 ? `(${orders.length})` : ''}</button>
        <button onClick={openAdd} style={{ background: GREEN, color: 'white', border: 'none', width: '52px', height: '52px', borderRadius: '50%', fontSize: '24px', marginTop: '-28px', boxShadow: '0 4px 12px rgba(21,128,61,0.4)' }}>+</button>
        <button onClick={() => { setView('chat'); setActiveChat(null) }} style={{ background: 'none', border: 'none', fontSize: '12px', color: view === 'chat' ? GREEN : '#333', fontWeight: view === 'chat' ? '800' : '400' }}>💬<br />Chat {chats.length > 0 ? `(${chats.length})` : ''}</button>
        <button onClick={() => setView('me')} style={{ background: 'none', border: 'none', fontSize: '12px', color: view === 'me' ? GREEN : '#333', fontWeight: view === 'me' ? '800' : '400' }}>👤<br />{user ? user.name.split(' ')[0] : 'Me'}</button>
      </div>
    </div>
  )
}