import { useState } from 'react'

export default function App() {
  const [listings, setListings] = useState([
    { id: 1, title: 'Native Chicken - Manok Bisaya', price: 350, location: 'Davao City', category: 'Poultry', img: '🐔', sold: false },
    { id: 2, title: 'Fresh Tilapia 1kg', price: 180, location: 'Toril, Davao', category: 'Fish', img: '🐟', sold: false },
    { id: 3, title: 'Organic Eggs Tray (30pcs)', price: 240, location: 'Mintal, Davao', category: 'Eggs', img: '🥚', sold: false },
    { id: 4, title: 'Goat - Kanding', price: 8500, location: 'Calinan, Davao', category: 'Livestock', img: '🐐', sold: false },
    { id: 5, title: 'Premium Rice - 25kg Sako', price: 1250, location: 'Bunawan, Davao', category: 'Grains', img: '🌾', sold: false },
    { id: 6, title: 'White Corn - Mais Puti 10kg', price: 450, location: 'Calinan, Davao', category: 'Grains', img: '🌽', sold: false },
    { id: 7, title: 'Brown Rice - Healthy 5kg', price: 380, location: 'Mintal, Davao', category: 'Grains', img: '🍚', sold: false },
    { id: 8, title: 'Palay - Unmilled Rice 50kg', price: 950, location: 'Toril, Davao', category: 'Grains', img: '🌾', sold: false },
  ])
  const [search, setSearch] = useState('')
  const [activeCat, setActiveCat] = useState('All')
  const [showForm, setShowForm] = useState(false)
  const [menuId, setMenuId] = useState(null)
  const [form, setForm] = useState({ title: '', price: '', location: '', category: 'Poultry' })

  const filtered = listings.filter(l => {
    const matchCat = activeCat === 'All' || l.category === activeCat
    const matchSearch = l.title.toLowerCase().includes(search.toLowerCase()) || l.location.toLowerCase().includes(search.toLowerCase())
    return matchCat && matchSearch
  })

  const addListing = () => {
    if (!form.title || !form.price) return alert('Please fill title and price')
    setListings([{ id: Date.now(), title: form.title, price: Number(form.price), location: form.location || 'Davao City', category: form.category, img: form.category === 'Grains' ? '🌾' : '📦', sold: false }, ...listings])
    setForm({ title: '', price: '', location: '', category: 'Poultry' })
    setShowForm(false)
    alert('Listing posted! ✅')
  }

  // NEW - DELETE & SOLD
  const deleteListing = (id, title) => {
    if (confirm(`Delete "${title}"?`)) {
      setListings(listings.filter(l => l.id !== id))
      setMenuId(null)
    }
  }
  const toggleSold = (id) => {
    setListings(listings.map(l => l.id === id ? { ...l, sold: !l.sold } : l))
    setMenuId(null)
  }

  const GREEN = '#15803d'
  const GREEN_LIGHT = '#dcfce7'
  const CATS = ['All', 'Poultry', 'Fish', 'Eggs', 'Livestock', 'Grains', 'Feeds']

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', background: '#f5f5f5', minHeight: '100vh', paddingBottom: '80px', width: '100%', overflowX: 'hidden' }}>
      <style>{`
        * { box-sizing: border-box; margin: 0; }
        .product-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; padding: 10px; width: 100%; }
        @media (min-width: 768px) { .product-grid { grid-template-columns: repeat(4, 1fr); max-width: 1100px; margin: 0 auto; } .main-wrap{ max-width: 1100px; margin: 0 auto; } }
        .card { background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 1px 4px rgba(0,0,0,0.08); position: relative; }
        .cat-btn { border: none; padding: 7px 14px; border-radius: 20px; font-size: 13px; white-space: nowrap; }
      `}</style>

      {/* BALANCED HEADER - Logo row + Search row */}
      <div style={{ background: GREEN, padding: '12px 12px 12px', position: 'sticky', top: 0, zIndex: 10, width: '100%' }}>
        <div className="main-wrap">
          {/* ROW 1: Logo + Cart - Balanced */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <div style={{ color: 'white', fontWeight: '800', fontSize: '20px' }}>🐾 AniMarket</div>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <span style={{ fontSize: '18px' }}>🔔</span>
              <button onClick={() => alert('Cart is empty 🛒')} style={{ background: 'none', border: 'none', fontSize: '22px' }}>🛒</button>
            </div>
          </div>
          {/* ROW 2: Search FULL WIDTH - No more cut */}
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Search manok, isda, bugas, mais..."
            style={{ width: '100%', padding: '11px 14px', borderRadius: '20px', border: 'none', outline: 'none', fontSize: '14px', marginTop: '10px' }} />
          {/* ROW 3: Categories - Centered & Wrapped */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px', width: '100%', justifyContent: 'center' }}>
            {CATS.map(c => (
              <button key={c} onClick={() => setActiveCat(c)} className="cat-btn"
                style={{ background: activeCat === c ? 'white' : 'rgba(255,255,255,0.25)', color: activeCat === c ? GREEN : 'white', fontWeight: activeCat === c ? '800' : '400' }}>{c}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="main-wrap" style={{ width: '100%' }}>
        <div style={{ background: 'white', margin: '10px', padding: '16px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
          <div>
            <div style={{ fontWeight: '800', fontSize: '17px' }}>Fresh from Davao Farmers 🌾</div>
            <div style={{ color: '#666', fontSize: '13px', marginTop: '4px' }}>Direct from farm • No middleman • COD available</div>
          </div>
          <div style={{ fontSize: '32px', flexShrink: 0 }}>🚜</div>
        </div>

        <div style={{ padding: '0 10px', fontWeight: '700', fontSize: '16px' }}>🔥 Fresh Today • {filtered.length} listings {activeCat !== 'All' ? `• ${activeCat}` : ''}</div>
        <div className="product-grid">
          {filtered.map(item => (
            <div key={item.id} className="card" style={{ opacity: item.sold ? 0.6 : 1 }}>
              {/* SOLD BADGE */}
              {item.sold && <div style={{ position: 'absolute', top: '10px', left: '10px', background: '#dc2626', color: 'white', padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '800', zIndex: 2 }}>SOLD OUT</div>}
              {/* ⋮ MENU - DELETE / SOLD */}
              <button onClick={() => setMenuId(menuId === item.id ? null : item.id)} style={{ position: 'absolute', top: '6px', right: '6px', background: 'rgba(255,255,255,0.9)', border: 'none', borderRadius: '50%', width: '30px', height: '30px', fontSize: '18px', zIndex: 2 }}>⋮</button>
              {menuId === item.id && (
                <div style={{ position: 'absolute', top: '38px', right: '6px', background: 'white', borderRadius: '10px', boxShadow: '0 4px 16px rgba(0,0,0,0.2)', zIndex: 5, overflow: 'hidden', width: '150px' }}>
                  <button onClick={() => toggleSold(item.id)} style={{ display: 'block', width: '100%', padding: '12px', border: 'none', background: 'white', textAlign: 'left', fontSize: '14px' }}>{item.sold ? '✅ Mark as Available' : '🏷️ Mark as Sold'}</button>
                  <button onClick={() => deleteListing(item.id, item.title)} style={{ display: 'block', width: '100%', padding: '12px', border: 'none', background: 'white', textAlign: 'left', fontSize: '14px', color: '#dc2626', borderTop: '1px solid #eee' }}>🗑️ Delete Listing</button>
                </div>
              )}
              <div style={{ background: GREEN_LIGHT, fontSize: '48px', textAlign: 'center', padding: '20px 0' }}>{item.img}</div>
              <div style={{ padding: '10px' }}>
                <div style={{ fontSize: '13px', fontWeight: '600', lineHeight: '1.3', minHeight: '34px', textDecoration: item.sold ? 'line-through' : 'none' }}>{item.title}</div>
                <div style={{ color: GREEN, fontWeight: '800', fontSize: '16px', marginTop: '6px' }}>₱{item.price.toLocaleString()}</div>
                <div style={{ color: '#888', fontSize: '12px', marginTop: '2px' }}>📍 {item.location} • {item.category}</div>
                {item.sold
                  ? <button disabled style={{ width: '100%', background: '#ccc', color: 'white', border: 'none', padding: '9px', borderRadius: '8px', marginTop: '8px', fontWeight: '700', fontSize: '13px' }}>Sold Out</button>
                  : <button onClick={() => alert(`Chat seller for: ${item.title}`)} style={{ width: '100%', background: GREEN, color: 'white', border: 'none', padding: '9px', borderRadius: '8px', marginTop: '8px', fontWeight: '700', fontSize: '13px' }}>Chat Seller</button>
                }
              </div>
            </div>
          ))}
        </div>
      </div>

      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 20, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '500px', borderRadius: '20px 20px 0 0', padding: '20px', paddingBottom: '30px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <b style={{ fontSize: '18px' }}>Sell Your Product</b>
              <button onClick={() => setShowForm(false)} style={{ border: 'none', background: '#eee', borderRadius: '50%', width: '30px', height: '30px' }}>✕</button>
            </div>
            <input placeholder="Product name - e.g. Rice 25kg" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '14px', borderRadius: '10px', border: '1px solid #ddd' }} />
            <input placeholder="Price in ₱" type="number" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '10px', borderRadius: '10px', border: '1px solid #ddd' }} />
            <input placeholder="Location - e.g. Toril, Davao" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '10px', borderRadius: '10px', border: '1px solid #ddd' }} />
            <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '10px', borderRadius: '10px', border: '1px solid #ddd' }}>
              <option>Poultry</option><option>Fish</option><option>Eggs</option><option>Livestock</option><option>Grains</option><option>Feeds</option>
            </select>
            <button onClick={addListing} style={{ width: '100%', background: GREEN, color: 'white', border: 'none', padding: '14px', borderRadius: '10px', marginTop: '14px', fontWeight: '800', fontSize: '16px' }}>Post Listing →</button>
          </div>
        </div>
      )}

      <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: 'white', display: 'flex', justifyContent: 'space-around', alignItems: 'center', padding: '10px 0 14px', borderTop: '1px solid #eee', zIndex: 15, width: '100%' }}>
        <button onClick={() => { setActiveCat('All'); setSearch(''); window.scrollTo({ top: 0, behavior: 'smooth' }) }} style={{ background: 'none', border: 'none', fontSize: '12px' }}>🏠<br />Home</button>
        <button onClick={() => alert('No orders yet.')} style={{ background: 'none', border: 'none', fontSize: '12px' }}>🛒<br />Orders</button>
        <button onClick={() => setShowForm(true)} style={{ background: GREEN, color: 'white', border: 'none', width: '52px', height: '52px', borderRadius: '50%', fontSize: '24px', marginTop: '-28px', boxShadow: '0 4px 12px rgba(21,128,61,0.4)' }}>+</button>
        <button onClick={() => alert('Chat coming soon')} style={{ background: 'none', border: 'none', fontSize: '12px' }}>💬<br />Chat</button>
        <button onClick={() => alert('Profile coming soon')} style={{ background: 'none', border: 'none', fontSize: '12px' }}>👤<br />Me</button>
      </div>
    </div>
  )
}