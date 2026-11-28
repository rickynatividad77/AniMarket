import { useState } from 'react'

export default function App() {
  const [listings, setListings] = useState([
    { id: 1, title: 'Native Chicken - Manok Bisaya', price: 350, location: 'Davao City', category: 'Poultry', img: '🐔' },
    { id: 2, title: 'Fresh Tilapia 1kg', price: 180, location: 'Toril, Davao', category: 'Fish', img: '🐟' },
    { id: 3, title: 'Organic Eggs Tray (30pcs)', price: 240, location: 'Mintal, Davao', category: 'Eggs', img: '🥚' },
    { id: 4, title: 'Goat - Kanding', price: 8500, location: 'Calinan, Davao', category: 'Livestock', img: '🐐' },
  ])
  const [search, setSearch] = useState('')
  const [activeCat, setActiveCat] = useState('All')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: '', price: '', location: '', category: 'Poultry' })

  // FIXED FILTER - category + search both work now
  const filtered = listings.filter(l => {
    const matchCat = activeCat === 'All' || l.category === activeCat
    const matchSearch = l.title.toLowerCase().includes(search.toLowerCase()) || l.location.toLowerCase().includes(search.toLowerCase())
    return matchCat && matchSearch
  })

  const addListing = () => {
    if (!form.title || !form.price) return alert('Please fill title and price')
    setListings([{ id: Date.now(), title: form.title, price: Number(form.price), location: form.location || 'Davao City', category: form.category, img: '📦' }, ...listings])
    setForm({ title: '', price: '', location: '', category: 'Poultry' })
    setShowForm(false)
    alert('Listing posted! ✅')
  }

  const chatSeller = (item) => {
    alert(`Chat seller for: ${item.title}\n📍 ${item.location}\nPrice: ₱${item.price}\n\nNext: we will connect this to Messenger / WhatsApp.`)
  }

  const GREEN = '#15803d'
  const GREEN_DARK = '#166534'
  const GREEN_LIGHT = '#dcfce7'

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', background: '#f5f5f5', minHeight: '100vh', paddingBottom: '80px', width: '100%', maxWidth: '100vw', overflowX: 'hidden', boxSizing: 'border-box' }}>
      <style>{`
        * { box-sizing: border-box; }
        .product-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; padding: 10px; width: 100%; }
        @media (min-width: 768px) { .product-grid { grid-template-columns: repeat(4, 1fr); max-width: 1100px; margin: 0 auto; } .main-wrap{ max-width: 1100px; margin: 0 auto; } }
        .card { background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 1px 4px rgba(0,0,0,0.08); width: 100%; }
        .cat-btn { border: none; padding: 7px 14px; border-radius: 20px; font-size: 13px; white-space: nowrap; }
      `}</style>

      {/* GREEN HEADER - FIXED WIDTH */}
      <div style={{ background: GREEN, padding: '12px 12px 14px', position: 'sticky', top: 0, zIndex: 10, width: '100%', boxSizing: 'border-box' }}>
        <div className="main-wrap" style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%' }}>
          <div style={{ color: 'white', fontWeight: '800', fontSize: '19px', whiteSpace: 'nowrap' }}>🐾 AniMarket</div>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search manok, isda, itlog..."
            style={{ flex: 1, minWidth: 0, padding: '10px 12px', borderRadius: '20px', border: 'none', outline: 'none', fontSize: '14px' }} />
          <button onClick={() => alert('Cart is empty for now 🛒')} style={{ background: 'none', border: 'none', fontSize: '22px' }}>🛒</button>
        </div>
        <div className="main-wrap" style={{ display: 'flex', gap: '8px', marginTop: '12px', overflowX: 'auto', paddingBottom: '2px', width: '100%' }}>
          {['All', 'Poultry', 'Fish', 'Eggs', 'Livestock', 'Feeds'].map(c => (
            <button key={c} onClick={() => setActiveCat(c)} className="cat-btn"
              style={{ background: activeCat === c ? 'white' : 'rgba(255,255,255,0.25)', color: activeCat === c ? GREEN : 'white', fontWeight: activeCat === c ? '800' : '400' }}>{c}</button>
          ))}
        </div>
      </div>

      <div className="main-wrap" style={{ width: '100%' }}>
        <div style={{ background: 'white', margin: '10px', padding: '16px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontWeight: '800', fontSize: '17px' }}>Fresh from Davao Farmers 🌾</div>
            <div style={{ color: '#666', fontSize: '13px', marginTop: '4px' }}>Direct from farm • No middleman • COD available</div>
          </div>
          <div style={{ fontSize: '32px' }}>🚜</div>
        </div>

        <div style={{ padding: '0 10px', fontWeight: '700', fontSize: '16px' }}>🔥 Fresh Today • {filtered.length} listings {activeCat !== 'All' ? `• ${activeCat}` : ''}</div>
        <div className="product-grid">
          {filtered.map(item => (
            <div key={item.id} className="card">
              <div style={{ background: GREEN_LIGHT, fontSize: '48px', textAlign: 'center', padding: '20px 0' }}>{item.img}</div>
              <div style={{ padding: '10px' }}>
                <div style={{ fontSize: '13px', fontWeight: '600', lineHeight: '1.3', minHeight: '34px' }}>{item.title}</div>
                <div style={{ color: GREEN, fontWeight: '800', fontSize: '16px', marginTop: '6px' }}>₱{item.price.toLocaleString()}</div>
                <div style={{ color: '#888', fontSize: '12px', marginTop: '2px' }}>📍 {item.location} • {item.category}</div>
                <button onClick={() => chatSeller(item)} style={{ width: '100%', background: GREEN, color: 'white', border: 'none', padding: '9px', borderRadius: '8px', marginTop: '8px', fontWeight: '700', fontSize: '13px' }}>Chat Seller</button>
              </div>
            </div>
          ))}
        </div>
        {filtered.length === 0 && <div style={{ textAlign: 'center', padding: '30px', color: '#888' }}>No listings for "{activeCat}" yet.<br />Be the first to post! 👇</div>}
      </div>

      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 20, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '500px', borderRadius: '20px 20px 0 0', padding: '20px', paddingBottom: '30px', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <b style={{ fontSize: '18px' }}>Sell Your Product</b>
              <button onClick={() => setShowForm(false)} style={{ border: 'none', background: '#eee', borderRadius: '50%', width: '30px', height: '30px' }}>✕</button>
            </div>
            <input placeholder="Product name - e.g. Native Chicken" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '14px', borderRadius: '10px', border: '1px solid #ddd', boxSizing: 'border-box' }} />
            <input placeholder="Price in ₱" type="number" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '10px', borderRadius: '10px', border: '1px solid #ddd', boxSizing: 'border-box' }} />
            <input placeholder="Location - e.g. Toril, Davao" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '10px', borderRadius: '10px', border: '1px solid #ddd', boxSizing: 'border-box' }} />
            <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} style={{ width: '100%', padding: '12px', marginTop: '10px', borderRadius: '10px', border: '1px solid #ddd' }}>
              <option>Poultry</option><option>Fish</option><option>Eggs</option><option>Livestock</option><option>Feeds</option>
            </select>
            <button onClick={addListing} style={{ width: '100%', background: GREEN, color: 'white', border: 'none', padding: '14px', borderRadius: '10px', marginTop: '14px', fontWeight: '800', fontSize: '16px' }}>Post Listing →</button>
          </div>
        </div>
      )}

      {/* BOTTOM NAV - NOW WORKING */}
      <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: 'white', display: 'flex', justifyContent: 'space-around', alignItems: 'center', padding: '10px 0 14px', borderTop: '1px solid #eee', zIndex: 15, width: '100%', boxSizing: 'border-box' }}>
        <button onClick={() => { setActiveCat('All'); setSearch(''); window.scrollTo({ top: 0, behavior: 'smooth' }) }} style={{ background: 'none', border: 'none', fontSize: '12px' }}>🏠<br />Home</button>
        <button onClick={() => alert('No orders yet. Buy something to see it here!')} style={{ background: 'none', border: 'none', fontSize: '12px' }}>🛒<br />Orders</button>
        <button onClick={() => setShowForm(true)} style={{ background: GREEN, color: 'white', border: 'none', width: '52px', height: '52px', borderRadius: '50%', fontSize: '24px', marginTop: '-28px', boxShadow: '0 4px 12px rgba(21,128,61,0.4)' }}>+</button>
        <button onClick={() => alert('Chat coming soon - we will connect Messenger here')} style={{ background: 'none', border: 'none', fontSize: '12px' }}>💬<br />Chat</button>
        <button onClick={() => alert('Profile coming soon')} style={{ background: 'none', border: 'none', fontSize: '12px' }}>👤<br />Me</button>
      </div>
    </div>
  )
}