import { useState } from 'react'

export default function App() {
  const [listings, setListings] = useState([
    { id: 1, title: 'Native Chicken - Manok Bisaya', price: 350, location: 'Davao City', category: 'Poultry', img: '🐔' },
    { id: 2, title: 'Fresh Tilapia 1kg', price: 180, location: 'Toril, Davao', category: 'Fish', img: '🐟' },
    { id: 3, title: 'Organic Eggs Tray (30pcs)', price: 240, location: 'Mintal, Davao', category: 'Eggs', img: '🥚' },
    { id: 4, title: 'Goat - Kanding', price: 8500, location: 'Calinan, Davao', category: 'Livestock', img: '🐐' },
  ])
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: '', price: '', location: '', category: 'Poultry' })

  const filtered = listings.filter(l => l.title.toLowerCase().includes(search.toLowerCase()))

  const addListing = () => {
    if (!form.title || !form.price) return alert('Please fill title and price')
    setListings([{ id: Date.now(), title: form.title, price: Number(form.price), location: form.location || 'Davao City', category: form.category, img: '📦' }, ...listings])
    setForm({ title: '', price: '', location: '', category: 'Poultry' })
    setShowForm(false)
  }

  return (
    <div style={{ fontFamily: 'system-ui, -apple-system, sans-serif', background: '#f5f5f5', minHeight: '100vh', paddingBottom: '80px' }}>
      <style>{`
        .product-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; padding: 10px; }
        @media (min-width: 768px) { .product-grid { grid-template-columns: repeat(4, 1fr); max-width: 1100px; margin: 0 auto; } .main-wrap{ max-width: 1100px; margin: 0 auto; } }
        .card { background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 1px 4px rgba(0,0,0,0.08); }
      `}</style>

      {/* SHOPEE-STYLE HEADER */}
      <div style={{ background: '#ff6a00', padding: '12px 12px 16px', position: 'sticky', top: 0, zIndex: 10 }}>
        <div className="main-wrap" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ color: 'white', fontWeight: '800', fontSize: '20px', whiteSpace: 'nowrap' }}>🐾 AniMarket</div>
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search manok, isda, itlog..."
            style={{ flex: 1, padding: '10px 12px', borderRadius: '20px', border: 'none', outline: 'none', fontSize: '14px' }}
          />
          <div style={{ fontSize: '22px' }}>🛒</div>
        </div>
        <div className="main-wrap" style={{ display: 'flex', gap: '8px', marginTop: '12px', overflowX: 'auto', paddingBottom: '2px' }}>
          {['All', 'Poultry', 'Fish', 'Eggs', 'Livestock', 'Feeds'].map(c => (
            <button key={c} onClick={() => setSearch(c === 'All' ? '' : c)} style={{ background: 'rgba(255,255,255,0.25)', color: 'white', border: 'none', padding: '6px 14px', borderRadius: '20px', fontSize: '13px', whiteSpace: 'nowrap' }}>{c}</button>
          ))}
        </div>
      </div>

      <div className="main-wrap">
        {/* BANNER */}
        <div style={{ background: 'white', margin: '10px', padding: '16px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontWeight: '800', fontSize: '18px' }}>Fresh from Davao Farmers 🌾</div>
            <div style={{ color: '#666', fontSize: '13px', marginTop: '4px' }}>Direct from farm • No middleman • COD available</div>
          </div>
          <div style={{ fontSize: '32px' }}>🚜</div>
        </div>

        {/* PRODUCTS - 2 COLUMNS ON PHONE LIKE SHOPEE */}
        <div style={{ padding: '0 10px', fontWeight: '700', fontSize: '16px' }}>🔥 Fresh Today • {filtered.length} listings</div>
        <div className="product-grid">
          {filtered.map(item => (
            <div key={item.id} className="card">
              <div style={{ background: '#fff3e6', fontSize: '48px', textAlign: 'center', padding: '20px 0' }}>{item.img}</div>
              <div style={{ padding: '10px' }}>
                <div style={{ fontSize: '13px', fontWeight: '600', lineHeight: '1.3', height: '34px', overflow: 'hidden' }}>{item.title}</div>
                <div style={{ color: '#ff6a00', fontWeight: '800', fontSize: '16px', marginTop: '6px' }}>₱{item.price.toLocaleString()}</div>
                <div style={{ color: '#888', fontSize: '12px', marginTop: '2px' }}>📍 {item.location} • {item.category}</div>
                <button style={{ width: '100%', background: '#ff6a00', color: 'white', border: 'none', padding: '8px', borderRadius: '8px', marginTop: '8px', fontWeight: '700', fontSize: '13px' }}>Chat Seller</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ADD FORM - POPUP LIKE SHOPEE */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 20, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '500px', borderRadius: '20px 20px 0 0', padding: '20px', paddingBottom: '30px' }}>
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
            <button onClick={addListing} style={{ width: '100%', background: '#ff6a00', color: 'white', border: 'none', padding: '14px', borderRadius: '10px', marginTop: '14px', fontWeight: '800', fontSize: '16px' }}>Post Listing →</button>
          </div>
        </div>
      )}

      {/* BOTTOM NAV - LIKE SHOPEE APP */}
      <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: 'white', display: 'flex', justifyContent: 'space-around', padding: '10px 0 14px', borderTop: '1px solid #eee', zIndex: 15 }}>
        <div style={{ textAlign: 'center', fontSize: '12px' }}>🏠<br />Home</div>
        <div style={{ textAlign: 'center', fontSize: '12px' }}>🛒<br />Orders</div>
        <button onClick={() => setShowForm(true)} style={{ background: '#ff6a00', color: 'white', border: 'none', width: '52px', height: '52px', borderRadius: '50%', fontSize: '24px', marginTop: '-28px', boxShadow: '0 4px 12px rgba(255,106,0,0.4)' }}>+</button>
        <div style={{ textAlign: 'center', fontSize: '12px' }}>💬<br />Chat</div>
        <div style={{ textAlign: 'center', fontSize: '12px' }}>👤<br />Me</div>
      </div>
    </div>
  )
}