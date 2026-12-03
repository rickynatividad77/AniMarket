import { useState, useEffect, useRef } from 'react';
import { supabase } from './supabaseClient'

const GREEN = '#15803d'
const GREEN_LIGHT = '#dcfce7'

const playChatAlert = (senderName, text) => {
  // 1. Sound - no file needed, built-in beep
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.frequency.value = 880; gain.gain.value = 0.2;
    osc.start(); setTimeout(() => osc.stop(), 200);
    setTimeout(() => { const o2 = ctx.createOscillator(); o2.connect(gain); gain.connect(ctx.destination); o2.frequency.value = 880; o2.start(); setTimeout(() => o2.stop(), 200); }, 250);
  } catch (e) {}
  // 2. Vibrate - mobile only
  try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {}
  // 3. Notification popup
  try {
    if (Notification.permission === 'granted') {
      new Notification(`💬 ${senderName} sa AniMarket`, { body: text, icon: '/favicon.ico' });
    }
  } catch (e) {}
};
export default function App() {
  const [listings, setListings] = useState([]);
  const [cats, setCats] = useState(['All', 'Vegetables', 'Fruits', 'Grains', 'Fish', 'Livestock', 'Poultry & Eggs', 'Wood']);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [chats, setChats] = useState([]);

  const prevMsgCount = useRef(0);
  useEffect(() => {
    const total = chats.reduce((sum, c) => sum + (c.messages?.length || 0), 0);
    if (prevMsgCount.current !== 0 && total > prevMsgCount.current) {
      const allMsgs = chats.flatMap(c => c.messages || []).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      const newest = allMsgs[0];
      if (newest && newest.sender !== user?.name) {
        playChatAlert(newest.sender, newest.text);
      }
    }
    prevMsgCount.current = total;
  }, [chats]);
  


  const [favorites, setFavorites] = useState([]);
  const [search, setSearch] = useState('')
  const [activeCat, setActiveCat] = useState('All')
  const [activeLoc, setActiveLoc] = useState('All Locations')
  const [showFavsOnly, setShowFavsOnly] = useState(false)
  const [view, setView] = useState('home')
  const [showForm, setShowForm] = useState(false)
  const [showLogin, setShowLogin] = useState(false)
  const [showCats, setShowCats] = useState(false)
  const [menuId, setMenuId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [activeChat, setActiveChat] = useState(null)
  
  const [openChatId, setOpenChatId] = useState(null);
const [chatMessages, setChatMessages] = useState([]);
const [chatInput, setChatInput] = useState('');
const [id] = useState(() => 'user-' + Date.now() + '-' + Math.floor(Math.random() * 10000));
const myId = id;

const shareListing = async (item) => {
  const text = `${item.title} - ₱${Number(item.price).toLocaleString()} sa AniMarket! Gikan kang ${item.seller} (${item.location}). ${window.location.origin}/?item=${item.id}`;
  if (navigator.share) {
    try { await navigator.share({ title: item.title, text, url: window.location.href }); } catch (e) {}
  } else {
    try { await navigator.clipboard.writeText(text); alert('Link copied! Pwede na i-share sa Messenger / Facebook.'); } catch (e) { alert(text); }
  }
};

const fetchOrders = async () => {
  const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false });
  if (error) { console.log('ORDERS ERROR:', error.message); setOrders([]); return; }
  setOrders(data || []);
};

// ✅ ORDERS - fetch from Supabase (both buyer + seller see same order)
useEffect(() => {
  if (!user) return;
  const loadOrders = async () => {
    const { data } = await supabase.from('orders').select('*').or(`buyer.eq.${user.name},seller.eq.${user.name}`).order('id', { ascending: false });
    if (data) setOrders(data);
  };


  loadOrders();
  const poll = setInterval(loadOrders, 3000);
  return () => clearInterval(poll);
}, [user]);

// ✅ FAVORITES - Supabase only, no localStorage - PASTE HERE
useEffect(() => {
  if (!user) { setFavorites([]); return; }
  const loadFavs = async () => {
    const { data } = await supabase.from('favorites').select('*').eq('user_name', user.name).order('id', { ascending: false });
    if (data) setFavorites(data);
  };
  loadFavs();
}, [user]);

// ✅ FAVORITES - Supabase version, works with toggleFav(id)
const toggleFav = async (listingId) => {
  if (!user) { alert('Login una para mag-favorite.'); setShowLogin(true); return; }
  const exists = favorites.find(f => String(f.listing_id) === String(listingId));
  if (exists) {
    await supabase.from('favorites').delete().eq('id', exists.id);
    setFavorites(favorites.filter(f => f.id !== exists.id));
  } else {
    // Find the item details to save
    const item = (listings || []).find(x => String(x.id) === String(listingId)) || detail || {};
    const { data, error } = await supabase.from('favorites').insert([{
      user_name: user.name,
      listing_id: listingId,
      title: item.title || '',
      price: item.price || 0,
      seller: item.seller || '',
      image_url: item.image_url || item.img || item.image || ''
    }]).select().single();
    if (error) { alert('Favorite failed: ' + error.message); return; }
    setFavorites([data, ...favorites]);
  }
};

const isFavId = (id) => favorites.some(f => String(f.listing_id) === String(id));

const isReserved = (id) => orders.some(o => Number(o.listing_id) === Number(id) && (o.status === 'Pending' || o.status === 'Reserved'));
 // ✅ REALTIME - fetch + listen for new messages for this listing
useEffect(() => {
  if (!openChatId) return;
  const load = async () => {
    const { data } = await supabase.from('messages').select('*').eq('chat_id', Number(openChatId)).order('created_at', { ascending: true });
    if (data) setChatMessages(prev => {
      // merge: keep optimistic temp messages + real ones, no duplicates
      const realIds = new Set(data.map(m => m.id));
      const temp = prev.filter(m => typeof m.id === 'number' && m.id > 1000000000000 && !realIds.has(m.id));
      // drop temp if its text already exists in real data
      const filteredTemp = temp.filter(t => !data.some(d => d.text === t.text && d.sender === t.sender));
      return [...data, ...filteredTemp];
    });
  };
  load();
  // ✅ Poll every 2 seconds as backup if Realtime is off
  const poll = setInterval(load, 2000);
  const channel = supabase.channel('chat-' + openChatId)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `chat_id=eq.${openChatId}` }, (payload) => {
      setChatMessages(prev => {
        if (prev.some(m => m.id === payload.new.id)) return prev;
        return [...prev.filter(m => !(typeof m.id === 'number' && m.id > 1000000000000 && m.text === payload.new.text)), payload.new];
      });
    })
    .subscribe((status) => console.log('CHAT STATUS:', status));
  return () => { clearInterval(poll); supabase.removeChannel(channel); };
}, [openChatId]);

const sendMessage = async () => {
  if (!chatInput.trim() || !openChatId) return;
  const txt = chatInput; setChatInput('');
  await supabase.from('messages').insert([{ chat_id: openChatId, sender: myId, text: txt }]);
};

  
  const [chatText, setChatText] = useState('')
  const [newCat, setNewCat] = useState('')
  const [loginForm, setLoginForm] = useState({ name: '', phone: '', location: 'Davao City' })
  const [form, setForm] = useState({ title: '', price: '', location: '', category: 'Poultry', phone: '', payment: ['COD'], img: '', emoji: '📦' })
  const [editingId, setEditingId] = useState(null)

  const loadListings = async () => {
    const { data, error } = await supabase.from('listings').select('*').order('created_at', { ascending: false })
    if (!error && data) setListings(data)
    setLoading(false)
  }
  
  const loadCats = async () => {
  const { data } = await supabase.from('categories').select('*').order('id');
  if (data && data.length > 0) {
    const names = data.map(c => c.name).filter(c => c !== 'All');
    setCats(['All', ...names]);
  }
};
  useEffect(() => { loadListings(); loadCats() }, [])
  
  
  
  // --- NEW: LOCATIONS LIST (auto from listings + defaults) ---
  const allLocations = ['All Locations', ...new Set([...listings.map(l => l.location).filter(Boolean), 'Davao City','Toril','Calinan','Bunawan','Mintal','Tugbok','Panabo','Tagum'])]
  
  const filtered = listings.filter(l => {
    const mCat = activeCat === 'All' || l.category === activeCat
    const mLoc = activeLoc === 'All Locations' || l.location === activeLoc
    const mSearch = (l.title + ' ' + l.location).toLowerCase().includes(search.toLowerCase())
    const mFav = !showFavsOnly || favorites.some(f => String(f.listing_id) === String(l.id))
    return mCat && mLoc && mSearch && mFav
  })

  const requireLogin = () => { if (!user) { setShowLogin(true); return false } return true }

 

  

  const onPhoto = (e) => {
    const file = e.target.files[0]; if (!file) return
    const img = new Image(); const url = URL.createObjectURL(file)
    img.onload = () => {
      const maxSize = 800; let w = img.width, h = img.height
      if (w > h) { if (w > maxSize) { h = h * maxSize / w; w = maxSize } }
      else { if (h > maxSize) { w = w * maxSize / h; h = maxSize } }
      const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h
      canvas.getContext('2d').drawImage(img, 0, 0, w, h)
      setForm(f => ({ ...f, img: canvas.toDataURL('image/jpeg', 0.7) }))
      URL.revokeObjectURL(url)
    }
    img.src = url
  }

  const openAdd = () => {
    if (!requireLogin()) return
    setEditingId(null)
    setForm({ title: '', price: '', location: user?.location || '', category: cats[0] || 'Poultry', phone: user?.phone || '', payment: ['COD'], img: '', emoji: '📦' })
    setShowForm(true)
  }
  
  const openEdit = (item) => {
  if (item.seller !== user?.name) {
    alert('You can only edit your own listing.');
    setMenuId(null);
    return;
  }
  setEditingId(item.id);
  setForm({
    title: item.title,
    price: item.price,
    location: item.location,
    category: item.category,
    phone: item.phone || '',
    payment: item.payment || ['COD'],
    img: item.img || '',
    emoji: item.emoji || '📦'
  });
  setMenuId(null);
  setShowForm(true);
};

  const saveListing = async () => {
    if (!form.title || !form.price) return alert('Fill title and price')
    if (!form.phone) return alert('Add contact number')
    const payload = { title: form.title, price: Number(form.price), location: form.location, category: form.category, phone: form.phone, payment: form.payment, img: form.img, emoji: form.emoji, seller: user?.name || 'Seller', sold: false }
    if (editingId) {
      const { error } = await supabase.from('listings').update(payload).eq('id', editingId)
      if (error) return alert('Save failed: ' + error.message)
      alert('Listing updated! ✅')
    } else {
      const { error } = await supabase.from('listings').insert([payload])
      if (error) return alert('Save failed: ' + error.message)
      alert('Listing posted! ✅')
    }
    setShowForm(false); setEditingId(null); setActiveCat('All'); setSearch(''); setView('home')
    await loadListings()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  
  const deleteListing = async (id, title) => {
  const target = listings.find(x => x.id === id);
  if (!target || target.seller !== user?.name) {
    alert('You can only delete your own listing.');
    setMenuId(null);
    return;
  }
  if (!confirm(`Delete "${title}"?`)) return;
  await supabase.from('listings').delete().eq('id', id);
  setMenuId(null);
  await loadListings();
};

 const toggleSold = async (id, currentSold) => {
  const target = listings.find(x => x.id === id);
  if (!target || target.seller !== user?.name) {
    alert('You can only change your own listing.');
    setMenuId(null);
    return;
  }
  await supabase.from('listings').update({ sold: !currentSold }).eq('id', id);
  setMenuId(null);
  await loadListings();
};

  const addCat = async () => {
    if (!newCat.trim()) return
    const { error } = await supabase.from('categories').insert([{ name: newCat.trim() }])
    if (error) return alert('Category exists or error: ' + error.message)
    setNewCat(''); await loadCats()
  }
  const removeCat = async (c) => {
    if (!confirm(`Remove "${c}"?`)) return
    await supabase.from('categories').delete().eq('name', c)
    await loadCats()
  }

  
 const loadChats = async () => {
  if (!user) return
  const { data } = await supabase.from('chats').select('*').or(`buyer.eq.${user.name},seller.eq.${user.name}`).order('created_at', { ascending: false })
  console.log("LOADCHATS FOR:", user.name, "GOT:", data) // <-- ADD THIS
  setChats(data || [])
}

useEffect(() => { if (user) loadChats() }, [user])

const loadMessages = async (chatId) => {
  const { data } = await supabase.from('messages').select('*').eq('chat_id', chatId).order('created_at', { ascending: true })
  if (data) setChatMessages(data)
}

// Realtime: auto-refresh when other person sends
useEffect(() => {
  if (!activeChat) return
  loadMessages(activeChat)
  const channel = supabase.channel('chat-' + activeChat)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `chat_id=eq.${activeChat}` }, () => loadMessages(activeChat))
    .subscribe()
  return () => supabase.removeChannel(channel)
}, [activeChat])

const startChat = async (item) => {
  if (!requireLogin()) return
  try {
    const { data: all } = await supabase.from('chats').select('*').eq('chat_id', item.id)
    const found = (all || []).find(c => c.buyer === user.name || c.seller === user.name)
    let chatId = found ? found.id : null
    if (!chatId) {
      const { data: created, error } = await supabase.from('chats').insert([{
        listing_id: item.id,
        listing_title: item.title,
        seller: item.seller,
        buyer: user.name,
        buyer_phone: user.phone,
        seller_phone: item.phone
      }]).select().single()
      if (error) { alert('Chat failed: ' + error.message); return }
      chatId = created.id
      await supabase.from('messages').insert([{
        chat_id: chatId,
        sender: 'system',
        text: `Chat about "${item.title}" - ₱${Number(item.price).toLocaleString()}`
      }])
    }
    await loadChats()
    setActiveChat(chatId)
    setView('chat')
    setDetail(null)
  } catch (e) {
    alert('Chat error: ' + e.message)
  }
}

const sendChat = async () => {
  if (!chatText.trim() || !activeChat) return
  const { error } = await supabase.from('messages').insert([{ chat_id: activeChat, sender: user?.name || 'Me', text: chatText }])
  if (error) return alert(error.message)
  setChatText('')
  await loadMessages(activeChat)
}

const handleReserve = async (item) => {
  if (!user) { alert('Login una para maka-reserve.'); setShowLogin(true); return; }
  if (!window.confirm(`Paliton ang ${item.title} for ₱${Number(item.price).toLocaleString()} gikan kang ${item.seller}?`)) return;
  // 1. Create order in SUPABASE - so BOTH phones see it
  const { data, error } = await supabase.from('orders').insert([{
    listing_id: item.id,
    title: item.title,
    price: item.price,
    seller: item.seller,
    seller_phone: item.phone || item.seller_phone,
    buyer: user.name,
    buyer_phone: user.phone,
    status: 'Pending'
  }]).select().single();
  if (error) { alert('Order failed: ' + error.message); console.log('ORDER ERROR:', error); return; }
  setOrders([data, ...orders]);
  // 2. Auto-message in chat so farmer sees it
  await supabase.from('messages').insert([{ chat_id: Number(item.id), sender: user.name, text: `Hi ${item.seller}! Gusto nako paliton ang ${item.title} for ₱${Number(item.price).toLocaleString()}. Palihug reserve para sa akoa. Salamat! 🙏` }]);
  alert(`Order placed! ✅\n${item.title}`);
  setDetail(null);
  setView('orders');
};


const placeOrder = (item) => {
  if (!user) { setShowLogin(true); return; }
  const newOrder = { id: Date.now(), title: item.title, price: item.price, seller: item.seller, sellerPhone: item.phone, buyer: user.name, buyerPhone: user.phone, date: new Date().toLocaleDateString(), status: 'Pending' };
  const updated = [newOrder, ...orders];
  setOrders(updated);
  
  alert(`Order placed! ✅\n${item.title}`);
  setDetail(null);
  setView('orders');
};

  const doLogin = () => {
  if (!loginForm.name || !loginForm.phone) return alert('Fill name and phone')
  setUser(loginForm);
  setActiveChat(null);
  setChats([]);
  setUser(loginForm);
  setShowLogin(false);
  setView('home');
  alert(`Welcome, ${loginForm.name}! 🌾`)
  loadChats();
}

  const togglePayment = (p) => setForm(f => ({ ...f, payment: f.payment.includes(p) ? f.payment.filter(x => x !== p) : [...f.payment, p] }))

  if (loading) return <div style={{ padding: '40px', textAlign: 'center', fontFamily: 'system-ui' }}>Loading AniMarket...</div>

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', background: '#f5f5f5', minHeight: '100vh', paddingBottom: '90px' }}>
      <style>{`* { box-sizing: border-box; margin: 0; } .product-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 8px; } @media (min-width: 768px) { .product-grid { grid-template-columns: repeat(4, 1fr); max-width: 1100px; margin: 0 auto; } .main-wrap{ max-width: 1100px; margin: 0 auto; } } .card { background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 1px 4px rgba(0,0,0,0.08); position: relative; min-width: 0; } .card img { display: block; width: 100%; height: 130px; object-fit: cover; } .cat-btn { border: none; padding: 7px 14px; border-radius: 20px; font-size: 13px; white-space: nowrap; }`}</style>
      <div style={{ background: GREEN, padding: '12px', position: 'sticky', top: 0, zIndex: 10 }}>
        <div className="main-wrap">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ color: 'white', fontWeight: '800', fontSize: '20px' }}>🌾 AniMarket</div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setShowCats(true)} style={{ background: 'rgba(255,255,255,0.25)', color: 'white', border: 'none', padding: '6px 10px', borderRadius: '20px', fontSize: '12px' }}>✏️ Categories</button>
              <button onClick={() => setView('orders')} style={{ background: 'none', border: 'none', fontSize: '20px' }}>🛒</button>
            </div>
          </div>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Search manok, isda, bugas, mais..." style={{ width: '100%', padding: '11px 14px', borderRadius: '20px', border: 'none', outline: 'none', marginTop: '10px' }} />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px', justifyContent: 'center' }}>
            
            {cats.map(c => <button key={c} onClick={() => setActiveCat(c)} className="cat-btn" style={{ background: activeCat === c ? 'white' : 'rgba(255,255,255,0.25)', color: activeCat === c ? GREEN : 'white' }}>{c}</button>)}
          </div>
        </div>
      </div>

      {view === 'home' && (
        <div className="main-wrap">
          <div style={{ background: 'white', margin: '10px', padding: '16px', borderRadius: '12px' }}>
            <div style={{ fontWeight: '800', fontSize: '17px' }}>Fresh from Davao Farmers</div>
            <div style={{ color: '#666', fontSize: '13px', marginTop: '4px' }}>{user ? `Hello, ${user.name}! 👋` : 'Login to sell & chat'}</div>
            {!user && <button onClick={() => setShowLogin(true)} style={{ background: GREEN, color: 'white', border: 'none', padding: '8px 14px', borderRadius: '20px', marginTop: '10px', fontWeight: '700' }}>Login / Sign Up →</button>}
          </div>

          {/* --- NEW: LOCATION + FAVORITES FILTER BAR --- */}
          <div style={{ display: 'flex', gap: '8px', padding: '0 10px', alignItems: 'center' }}>
            <select value={activeLoc} onChange={e => setActiveLoc(e.target.value)} style={{ flex: 1, padding: '10px', borderRadius: '10px', border: '1px solid #ddd', background: 'white', fontWeight: '600' }}>
              {allLocations.map(loc => <option key={loc} value={loc}>📍 {loc}</option>)}
            </select>
            <button onClick={() => setShowFavsOnly(!showFavsOnly)} style={{ padding: '10px 14px', borderRadius: '10px', border: showFavsOnly ? `2px solid #dc2626` : '1px solid #ddd', background: showFavsOnly ? '#fee2e2' : 'white', fontWeight: '700', whiteSpace: 'nowrap' }}>
              {showFavsOnly ? '❤️ Favorites (' + favorites.length + ')' : '🤍 Favorites (' + favorites.length + ')'}
            </button>
          </div>

          <div style={{ padding: '12px 10px 0', fontWeight: '700' }}>
            {showFavsOnly ? `❤️ Your Favorites • ${filtered.length}` : `🔥 Fresh Today • ${filtered.length} listings`} {activeCat !== 'All' ? `• ${activeCat}` : ''} {activeLoc !== 'All Locations' ? `• ${activeLoc}` : ''}
          </div>
          {showFavsOnly && filtered.length === 0 && <div style={{ background: 'white', margin: '10px', padding: '30px', borderRadius: '12px', textAlign: 'center', color: '#888' }}>No favorites yet.<br />Tap the heart ❤️ on any product to save it here.</div>}
          <div className="product-grid">
            {filtered.map(item => (
              <div key={item.id} className="card" style={{ opacity: item.sold ? 0.6 : 1 }}>
                {item.sold && <div style={{ position: 'absolute', top: '10px', left: '10px', background: '#dc2626', color: 'white', padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '800', zIndex: 2 }}>SOLD OUT</div>}
                <button onClick={() => toggleFav(item.id)} style={{ position: 'absolute', top: '6px', left: '6px', background: 'rgba(255,255,255,0.95)', border: 'none', borderRadius: '50%', width: '32px', height: '32px', zIndex: 2, fontSize: '16px' }}>{favorites.includes(item.id) ? '❤️' : '🤍'}</button>
                <button onClick={(e) => { e.stopPropagation(); setMenuId(item.id);}} style={{ position: 'absolute', top: '6px', right: '6px', background: 'rgba(255,255,255,0.95)', border: 'none', borderRadius: '50%', width: '30px', height: '30px', zIndex: 2 }}>⋮</button>
                
                {menuId === item.id && (
  <div onClick={() => setMenuId(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
    <div onClick={e => e.stopPropagation()} style={{ background: 'white', width: '100%', maxWidth: '320px', borderRadius: '16px', padding: '8px', textAlign: 'center' }}>
      <div style={{ padding: '12px', fontWeight: '800' }}>{item.title}</div>
      <button onClick={() => { setMenuId(null); shareListing(item); }} style={{ display: 'block', width: '100%', padding: '14px', border: 'none', background: 'white', textAlign: 'center', borderTop: '1px solid #eee' }}>🔗 Share Listing</button>
      {item.seller === user?.name && (
        <>
          <button onClick={() => { setMenuId(null); openEdit(item); }} style={{ display: 'block', width: '100%', padding: '14px', border: 'none', background: 'white', textAlign: 'center', borderTop: '1px solid #eee' }}>✏️ Edit Listing</button>
          <button onClick={() => { setMenuId(null); toggleSold(item.id, item.sold); }} style={{ display: 'block', width: '100%', padding: '14px', border: 'none', background: 'white', textAlign: 'center', borderTop: '1px solid #eee' }}>{item.sold ? '✅ Mark as Available' : '🏷️ Mark as Sold'}</button>
          <button onClick={() => { setMenuId(null); deleteListing(item.id, item.title); }} style={{ display: 'block', width: '100%', padding: '14px', border: 'none', background: 'white', textAlign: 'center', color: '#dc2626', borderTop: '1px solid #eee' }}>🗑️ Delete Listing</button>
        </>
      )}
      <button onClick={() => setMenuId(null)} style={{ display: 'block', width: '100%', padding: '14px', border: 'none', background: '#f3f4f6', fontWeight: '700', marginTop: '8px', borderRadius: '10px' }}>Cancel</button>
    </div>
  </div>
)}

              

                <div onClick={() => setDetail(item)} style={{ cursor: 'pointer' }}>
                  {item.img ? <img src={item.img} style={{ width: '100%', height: '120px', objectFit: 'cover' }} /> : <div style={{ background: GREEN_LIGHT, fontSize: '48px', textAlign: 'center', padding: '20px 0' }}>{item.emoji}</div>}
                  <div style={{ padding: '10px' }}>
                    <div style={{ fontSize: '13px', fontWeight: '600', minHeight: '34px' }}>{item.title}</div>
                    <div style={{ color: GREEN, fontWeight: '800', fontSize: '16px', marginTop: '6px' }}>₱{Number(item.price).toLocaleString()}</div>
                    <div style={{ color: '#888', fontSize: '12px' }}>📍 {item.location} • {item.category} • 👤 {item.seller}</div>
                    <div style={{ fontSize: '11px', color: GREEN }}>📞 {item.phone} • 💳 {(item.payment || []).join(' / ')}</div>
                  </div>
                </div>
                <div style={{ padding: '0 8px 8px', display: 'flex', gap: '4px' }}>
  <button onClick={() => setOpenChatId(openChatId === item.id ? null : item.id)} style={{ flex: 1, minWidth: 0, background: 'white', color: GREEN, border: `1px solid ${GREEN}`, padding: '8px 2px', borderRadius: '8px', fontWeight: '700', fontSize: '12px' }}>Chat</button>
  <button onClick={() => handleReserve(item)} disabled={item.sold} style={{ flex: 1, minWidth: 0, background: item.sold ? '#ccc' : GREEN, color: 'white', border: 'none', padding: '8px 2px', borderRadius: '8px', fontWeight: '700', fontSize: '12px', whiteSpace: 'nowrap' }}>{item.sold ? 'Sold' : '🛒 Buy'}</button>
</div>

              </div>
            ))}
          </div>
        </div>
      )}
     {view === 'orders' && (<div className="main-wrap" style={{ padding: '14px', paddingBottom: '100px' }}><h3>🛒 My Deals ({(orders || []).length})</h3><p style={{ color: '#666', fontSize: '13px' }}>Reserved = naghulat pa ug meet-up. Done = nakuha na.</p>{(orders || []).length === 0 && <div style={{ background: 'white', padding: '30px', borderRadius: '12px', textAlign: 'center', color: '#888' }}>Wala pa kay gi-reserve.<br/>Tap Paliton sa usa ka post.</div>}{(orders || []).map(o => (<div key={o.id} style={{ background: 'white', padding: '14px', borderRadius: '12px', marginBottom: '10px', borderLeft: `5px solid ${o.status === 'Done' ? GREEN : o.status === 'Cancelled' ? '#dc2626' : '#ff9800'}` }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><b>{o.title}</b><span style={{ background: o.status === 'Done' ? '#dcfce7' : o.status === 'Cancelled' ? '#fee2e2' : '#fff3e0', padding: '3px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '800' }}>{o.status}</span></div><div style={{ fontSize: '13px', color: '#666', marginTop: '6px' }}>₱{o.price} • Seller: {o.seller}</div><div style={{ fontSize: '13px', marginTop: '4px' }}>📞 {o.sellerPhone || o.phone || o.seller_phone || 'No phone'} — tawag lang kung dili mo-reply</div><div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}><button onClick={() => { setOpenChatId(o.listing_id || o.listingId || o.id); setView('chat'); }} style={{ flex: 1, background: GREEN, color: 'white', border: 'none', padding: '10px', borderRadius: '10px', fontWeight: '700' }}>💬 Chat</button><button onClick={async () => { const { error } = await supabase.from('orders').update({ status: 'Done' }).eq('id', o.id); if (error) return alert(error.message); setOrders(orders.map(x => x.id === o.id ? { ...x, status: 'Done' } : x)); alert('Order marked as Done! ✅'); }} style={{ flex: 1, background: '#dcfce7', color: '#166534', border: 'none', padding: '10px', borderRadius: '10px', fontWeight: '700' }}>✅ Done</button><button onClick={async () => { if (!confirm('Cancel this order?')) return; const { error } = await supabase.from('orders').update({ status: 'Cancelled' }).eq('id', o.id); if (error) return alert(error.message); setOrders(orders.map(x => x.id === o.id ? { ...x, status: 'Cancelled' } : x)); }} style={{ flex: 1, background: '#fee2e2', color: '#dc2626', border: 'none', padding: '10px', borderRadius: '10px', fontWeight: '700' }}>❌ Cancel</button></div></div>))}</div>)}
      {view === 'chat' && !activeChat && (<div className="main-wrap" style={{ padding: '14px' }}><h3>💬 My Chats ({chats.length})</h3>{chats.length === 0 && <div style={{ background: 'white', padding: '30px', borderRadius: '12px', textAlign: 'center', color: '#888' }}>No chats yet.<br/>Tap Chat on a listing to start.</div>}{chats.map(c => (<div key={c.id} onClick={() => setActiveChat(c.id)} style={{ background: 'white', padding: '14px', borderRadius: '12px', marginBottom: '10px', cursor: 'pointer' }}><b>{c.title || c.listing_title || 'Listing'}</b><div style={{ fontSize: '13px', color: '#666' }}>{user && user.name === c.seller ? 'Buyer: ' + c.buyer : 'Seller: ' + c.seller} • Tap to open →</div></div>))}</div>)}
      {view === 'chat' && activeChat && (() => {
  const c = chats.find(x => x.id === activeChat)
if (!c) {
  // If we have loaded chats but activeChat isn't in them, clear it so list shows
  if (chats.length > 0 && activeChat) {
    setTimeout(() => setActiveChat(null), 0)
  }
  return <div style={{ padding: '20px', textAlign: 'center' }}>Loading chat...<br /><button onClick={() => { setActiveChat(null); loadChats() }} style={{ marginTop: '10px', padding: '10px 16px', borderRadius: '10px', border: '1px solid #ddd', background: 'white' }}>← Back to Chats</button></div>
}
  return (
    <div className="main-wrap" style={{ padding: '14px' }}>
      <button onClick={() => { setActiveChat(null); loadChats() }} style={{ background: 'none', border: 'none', fontWeight: '700' }}>← Back</button>
      <div style={{ background: 'white', padding: '12px', borderRadius: '12px', margin: '10px 0' }}>
        <b>{c.seller === user?.name ? `Buyer: ${c.buyer}` : `Seller: ${c.seller}`}</b>
        <div style={{ fontSize: '13px', color: '#666' }}>{c.listing_title} • 📞 {c.seller === user?.name ? c.buyer_phone : c.seller_phone}</div>
      </div>
      <div style={{ background: 'white', padding: '12px', borderRadius: '12px', minHeight: '200px' }}>
        {chatMessages.map((m, i) => (
          <div key={i} style={{ textAlign: m.sender === 'system' ? 'center' : m.sender === user?.name ? 'right' : 'left', marginBottom: '8px' }}>
            <div style={{ fontSize: '11px', color: '#999' }}>{m.sender === 'system' ? '' : m.sender}</div>
            <span style={{ display: 'inline-block', background: m.sender === user?.name ? GREEN : '#eee', color: m.sender === user?.name ? 'white' : '#111', padding: '8px 12px', borderRadius: '16px' }}>{m.text}</span>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
        <input value={chatText} onChange={e => setChatText(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendChat()} placeholder="Type message..." style={{ flex: 1, padding: '12px', borderRadius: '20px', border: '1px solid #ddd' }} />
        <button onClick={sendChat} style={{ background: GREEN, color: 'white', border: 'none', padding: '12px 18px', borderRadius: '20px' }}>Send</button>
      </div>
    </div>
  )
})()}
{view === 'me' && (<div className="main-wrap" style={{ padding: '14px' }}><div style={{ background: 'white', padding: '20px', borderRadius: '12px', textAlign: 'center' }}>{user ? (<><h3>{user.name}</h3><div style={{ color: '#666' }}>📞 {user.phone}<br />📍 {user.location}</div><button onClick={async () => { if (typeof Notification === 'undefined') { alert('Naa ka sa Messenger browser — dili mo-work ang notification dinhi. Tap ⋮ sa taas → Open in Chrome, then balik diri ug tap kini ulit.'); return; } const p = await Notification.requestPermission(); if (p === 'granted') { alert('Notifications ON! Makadawat ka og tingog kung naay mo-chat.'); try { const ctx = new (window.AudioContext || window.webkitAudioContext)(); const o = ctx.createOscillator(); o.connect(ctx.destination); o.start(); setTimeout(() => o.stop(), 150); } catch (e) {} } else { alert('Please tap Allow para mo-tingog kung naay mo-chat. Kung dili mo-gawas ang Allow, i-open sa Chrome, dili sa Messenger.'); } }} style={{ background: GREEN, color: 'white', border: 'none', padding: '12px 20px', borderRadius: '10px', marginTop: '12px', fontWeight: '700', width: '100%' }}>🔔 I-ON ang Chat Notifications</button><button onClick={() => { setUser(null); setActiveChat(null); setChats([]); setChatText(''); setView('home') }} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '10px 20px', borderRadius: '10px', marginTop: '10px', fontWeight: '700', width: '100%' }}>Logout</button></>) : (<><p>Login to sell, chat & order</p><button onClick={() => setShowLogin(true)} style={{ background: GREEN, color: 'white', border: 'none', padding: '12px 24px', borderRadius: '10px', marginTop: '10px' }}>Login</button></>)}</div><div style={{ background: 'white', padding: '16px', borderRadius: '12px', marginTop: '10px', textAlign: 'center' }}><b>❤️ My Favorites ({favorites.length})</b><div style={{ fontSize: '13px', color: '#666', marginTop: '6px' }}>Saved listings show here</div><button onClick={() => { setView('home'); setShowFavsOnly(true) }} style={{ background: GREEN, color: 'white', border: 'none', padding: '10px 20px', borderRadius: '10px', marginTop: '10px', fontWeight: '700' }}>View Favorites →</button></div></div>)}
      {detail && (<div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 30, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={() => setDetail(null)}><div onClick={e => e.stopPropagation()} style={{ background: 'white', width: '100%', maxWidth: '500px', borderRadius: '20px 20px 0 0', padding: '20px' }}>{detail.img ? <img src={detail.img} style={{ width: '100%', height: '220px', objectFit: 'cover', borderRadius: '12px' }} /> : <div style={{ background: GREEN_LIGHT, fontSize: '64px', textAlign: 'center', padding: '30px', borderRadius: '12px' }}>{detail.emoji}</div>}<div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '12px' }}><h3>{detail.title}</h3><button onClick={() => setDetail(null)} style={{ border: 'none', background: '#eee', borderRadius: '50%', width: '30px', height: '30px' }}>✕</button></div><div style={{ color: GREEN, fontWeight: '800', fontSize: '22px' }}>₱{Number(detail.price).toLocaleString()}</div><div style={{ marginTop: '12px', fontSize: '14px', lineHeight: '1.8' }}>👤 {detail.seller}<br />📞 {detail.phone}<br />📍 {detail.location}<br />💳 {(detail.payment || []).join(' • ')}</div><div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}><button onClick={() => toggleFav(detail.id)} style={{ background: 'white', border: '1px solid #ddd', padding: '13px', borderRadius: '10px', fontSize: '18px' }}>{favorites.includes(detail.id) ? '❤️' : '🤍'}</button><button onClick={() => setDetail(null)} style={{ flex: 1, background: GREEN, color: 'white', border: 'none', padding: '13px', borderRadius: '10px', fontWeight: '800' }}>Close</button></div></div></div>)}
      {showLogin && (<div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}><div style={{ background: 'white', width: '100%', maxWidth: '400px', borderRadius: '16px', padding: '22px' }}><h3>Login</h3><input placeholder="Full Name *" value={loginForm.name} onChange={e => setLoginForm({ ...loginForm, name: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '14px', borderRadius: '10px', border: '1px solid #ddd' }} /><input placeholder="Phone *" value={loginForm.phone} onChange={e => setLoginForm({ ...loginForm, phone: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '10px', borderRadius: '10px', border: '1px solid #ddd' }} /><input placeholder="Location" value={loginForm.location} onChange={e => setLoginForm({ ...loginForm, location: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '10px', borderRadius: '10px', border: '1px solid #ddd' }} /><button onClick={doLogin} style={{ width: '100%', background: GREEN, color: 'white', border: 'none', padding: '13px', borderRadius: '10px', marginTop: '14px', fontWeight: '800' }}>Login →</button><button onClick={() => setShowLogin(false)} style={{ width: '100%', background: 'none', border: 'none', padding: '10px', color: '#888' }}>Cancel</button></div></div>)}
     {showCats && (<div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 40, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={() => setShowCats(false)}><div onClick={e => e.stopPropagation()} style={{ background: 'white', width: '100%', maxWidth: '500px', borderRadius: '20px 20px 0 0', padding: '20px' }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><b>Categories</b><button onClick={() => setShowCats(false)} style={{ border: 'none', background: '#eee', borderRadius: '50%', width: '30px', height: '30px' }}>✕</button></div>{cats.map(c => (<div key={c} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', borderBottom: '1px solid #eee' }}><span>🏷️ {c}</span><span style={{ color: GREEN, fontWeight: '700' }}>{listings.filter(l => l.category === c).length} items</span></div>))}</div></div>)}
      {showForm && (<div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 40, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}><div style={{ background: 'white', width: '100%', maxWidth: '500px', borderRadius: '20px 20px 0 0', padding: '20px', maxHeight: '92vh', overflowY: 'auto' }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><b>{editingId ? '✏️ Edit Listing' : 'Sell Your Product'}</b><button onClick={() => setShowForm(false)} style={{ border: 'none', background: '#eee', borderRadius: '50%', width: '30px', height: '30px' }}>✕</button></div><label style={{ display: 'block', marginTop: '14px', background: '#f8fafc', border: '2px dashed #ccc', borderRadius: '12px', padding: '14px', textAlign: 'center' }}>{form.img ? <img src={form.img} style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '10px' }} /> : <div style={{ fontSize: '32px' }}>📷</div>}<div style={{ fontSize: '13px', color: '#666' }}>{form.img ? 'Tap to change photo' : 'Tap to Upload Photo'}</div><input type="file" accept="image/*" onChange={onPhoto} style={{ display: 'none' }} /></label><input placeholder="Product name *" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '10px', borderRadius: '10px', border: '1px solid #ddd' }} /><input placeholder="Price *" type="number" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '10px', borderRadius: '10px', border: '1px solid #ddd' }} /><input placeholder="Location (e.g. Toril, Calinan)" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '10px', borderRadius: '10px', border: '1px solid #ddd' }} /><select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '10px', borderRadius: '10px', border: '1px solid #ddd' }}>{cats.map(c => <option key={c}>{c}</option>)}</select><div style={{ fontWeight: '700', marginTop: '14px' }}>📞 Contact</div><input placeholder="Phone *" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '8px', borderRadius: '10px', border: '1px solid #ddd' }} /><div style={{ fontWeight: '700', marginTop: '14px' }}>💳 Payment</div><div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>{['COD','GCash','Bank Transfer','Cash on Pickup'].map(p => (<button key={p} type="button" onClick={() => togglePayment(p)} style={{ padding: '8px 14px', borderRadius: '20px', border: form.payment.includes(p) ? `2px solid ${GREEN}` : '1px solid #ddd', background: form.payment.includes(p) ? GREEN_LIGHT : 'white' }}>{form.payment.includes(p) ? '✓ ' : ''}{p}</button>))}</div><button onClick={saveListing} style={{ width: '100%', background: GREEN, color: 'white', border: 'none', padding: '14px', borderRadius: '10px', marginTop: '16px', fontWeight: '800' }}>{editingId ? 'Save Changes →' : 'Post Listing →'}</button></div></div>)}
      
      {/* ✅ SHOPEE-STYLE CHAT WINDOW */}
{openChatId && (() => {
  const chatItem = filtered.find(i => i.id === openChatId);
  if (!chatItem) return null;
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'flex-end' }} onClick={() => setOpenChatId(null)}>
      <div style={{ background: 'white', width: '100%', height: '85%', borderRadius: '20px 20px 0 0', display: 'flex', flexDirection: 'column', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
        
        {/* Header - like Shopee */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', borderBottom: '1px solid #eee' }}>
          <button onClick={() => setOpenChatId(null)} style={{ border: 'none', background: 'none', fontSize: '22px' }}>←</button>
          {chatItem.img ? <img src={chatItem.img} style={{ width: '44px', height: '44px', objectFit: 'cover', borderRadius: '8px' }} /> : <div style={{ width: '44px', height: '44px', background: GREEN_LIGHT, borderRadius: '8px', textAlign: 'center', fontSize: '24px' }}>{chatItem.emoji}</div>}
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: '800', fontSize: '14px' }}>{chatItem.seller} • {chatItem.title}</div>
            <div style={{ color: GREEN, fontWeight: '800', fontSize: '13px' }}>₱{Number(chatItem.price).toLocaleString()} • {chatItem.location}</div>
          </div>
          <button onClick={() => setOpenChatId(null)} style={{ border: 'none', background: 'none', fontSize: '20px' }}>✕</button>
        </div>

        {/* Product bar */}
        <div style={{ background: '#f8fafc', padding: '8px 12px', fontSize: '12px', color: '#666' }}>💬 You're chatting about this listing • 📞 {chatItem.phone}</div>

        {/* Messages area - WIRED */}
<div style={{ flex: 1, padding: '16px', overflowY: 'auto', background: '#f5f5f5', display: 'flex', flexDirection: 'column', gap: '8px' }}>
  <div style={{ background: 'white', padding: '12px', borderRadius: '12px', fontSize: '13px', color: '#555', textAlign: 'center' }}>
    Say hi to {chatItem.seller}! 👋<br/>Ask if it's still available.
  </div>
  
  {chatMessages.map((m) => (
  <div key={m.id} style={{ alignSelf: m.sender === myId ? 'flex-end' : 'flex-start', background: m.sender === myId ? GREEN : 'white', color: m.sender === myId ? 'white' : '#333', padding: '10px 14px', borderRadius: '16px', maxWidth: '80%', fontSize: '14px' }}>
    {m.text}
  </div>
))}

</div>

{/* Input - WIRED */}
<div style={{ display: 'flex', gap: '8px', padding: '10px', borderTop: '1px solid #eee', paddingBottom: '20px' }}>
  <input
  value={chatInput}
  onChange={e => setChatInput(e.target.value)}
  onKeyDown={e => { if (e.key === 'Enter') sendMessage(); }}
  placeholder={`Message ${chatItem.seller}...`}
  style={{ flex: 1, padding: '12px', borderRadius: '20px', border: '1px solid #ddd', outline: 'none' }}
/>
<button onClick={sendMessage} style={{ background: GREEN, color: 'white', border: 'none', borderRadius: '50%', width: '44px', height: '44px', fontSize: '18px' }}>➤</button>

</div>
      </div>
    </div>
  );
})()}
{/* ✅ END CHAT WINDOW */}
      <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: 'white', display: 'flex', justifyContent: 'space-around', alignItems: 'center', padding: '10px 0 14px', borderTop: '1px solid #eee', zIndex: 15 }}>
        <button onClick={() => { setView('home'); setActiveChat(null); setShowFavsOnly(false) }} style={{ background: 'none', border: 'none', fontSize: '12px', color: view === 'home' ? GREEN : '#333' }}>🏠<br />Home</button>
        <button onClick={() => setView('orders')} style={{ background: 'none', border: 'none', fontSize: '12px', color: view === 'orders' ? GREEN : '#333' }}>🛒<br />Orders</button>
        <button onClick={openAdd} style={{ background: GREEN, color: 'white', border: 'none', padding: '8px 18px', borderRadius: '20px', fontWeight: '800', fontSize: '12px', display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: '1.1' }}><span style={{ fontSize: '18px' }}>🌾</span><span>Sell</span></button>
        
        <button onClick={() => setView('me')} style={{ background: 'none', border: 'none', fontSize: '12px', color: view === 'me' ? GREEN : '#333' }}>👤<br />Me</button>
      </div>
    </div>
     
  )
  }
