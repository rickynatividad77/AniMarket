import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

const CROP_EMOJI = {
  mangosteen: '🟣', mango: '🥭', durian: '🦔', banana: '🍌',
  cacao: '🍫', coffee: '☕', coconut: '🥥', pomelo: '🍊',
  lanzones: '🍇', rambutan: '🔴', corn: '🌽', rice: '🍚',
  vegetable: '🥬', eggplant: '🍆', tomato: '🍅'
}

function getEmoji(crop) {
  if (!crop) return '🌾'
  const lower = crop.toLowerCase()
  for (let key in CROP_EMOJI) {
    if (lower.includes(key)) return CROP_EMOJI[key]
  }
  return '🌾'
}

export default function App() {
  const [products, setProducts] = useState([])
  const [search, setSearch] = useState('')
  const [filterLoc, setFilterLoc] = useState('All')
  const [sortBy, setSortBy] = useState('newest')
  const [form, setForm] = useState({
    crop: '', farmer: '', phone: '', qty: '', price: '',
    loc: '', delivery: 'Pickup', note: '', harvest_date: '',
    cons: '', img: '', gcash_num: '', gcash_qr: ''
  })
  const [msg, setMsg] = useState('')
    const [editingId, setEditingId] = useState(null)
    const [showQR, setShowQR] = useState({})
    const [uploadingQR, setUploadingQR] = useState(false)

      const [uploadingCrop, setUploadingCrop] = useState(false)

  async function uploadCropPhoto(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploadingCrop(true)
    const fileName = `crop-${Date.now()}-${file.name}`
    const { error } = await supabase.storage.from('images').upload(fileName, file)
    if (error) {
      setMsg('❌ Photo upload failed: ' + error.message)
      setUploadingCrop(false)
      return
    }
    const { data } = supabase.storage.from('images').getPublicUrl(fileName)
    setForm({ ...form, img: data.publicUrl })
    setUploadingCrop(false)
    setMsg('✅ Crop photo uploaded!')
  }

  async function uploadQR(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploadingQR(true)
    const fileName = `gcash-${Date.now()}-${file.name}`
    const { error } = await supabase.storage.from('images').upload(fileName, file)
    if (error) {
      setMsg('❌ QR upload failed: ' + error.message)
      setUploadingQR(false)
      return
    }
    const { data } = supabase.storage.from('images').getPublicUrl(fileName)
    setForm({ ...form, gcash_qr: data.publicUrl })
    setUploadingQR(false)
    setMsg('✅ GCash QR uploaded!')
  }

  async function load() {
    const { data } = await supabase.from('products').select('*').order('created_at', { ascending: false })
    if (data) setProducts(data)
  }
  useEffect(() => { load() }, [])

   async function deletePost(id) {
  if (!confirm('Delete this crop? Sold out na ba?')) return
  const { error } = await supabase.from('products').delete().eq('id', id)
  if (error) { alert('❌ Delete failed: ' + error.message); return }
  alert('✅ Deleted!')
  load()
  }

  function startEdit(p) {
    setEditingId(p.id)
    setForm({ crop: p.crop, farmer: p.farmer, phone: p.phone, qty: p.qty, unit: p.unit, price: p.price, loc: p.loc, gcash_num: p.gcash_num || '', gcash_qr: p.gcash_qr || '', img: p.img || '' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setMsg('✏️ Editing - update and tap Update Crop')
  }

  async function updatePost(e) {
  e.preventDefault()
  const { error } = await supabase.from('products').update({
    crop: form.crop,
    farmer: form.farmer,
    phone: form.phone,
    qty: parseInt(form.qty) || 0,
    price: parseInt(form.price) || 0,
    loc: form.loc,
    delivery: form.delivery,
    note: form.note,
    harvest_date: form.harvest_date,
    img: form.img,
    gcash_num: form.gcash_num,
    gcash_qr: form.gcash_qr
  }).eq('id', editingId)
  if (error) setMsg('❌ Update failed: ' + error.message)
  else {
    setMsg('✅ Updated!')
    setEditingId(null)
    setForm({ crop: '', farmer: '', phone: '', qty: '', price: '', loc: '', delivery: 'Pickup', note: '', harvest_date: '', cons: '', img: '', gcash_num: '', gcash_qr: '' })
    load()
  }
}
  async function handleSubmit(e) {
    e.preventDefault()
    const today = new Date().toISOString().split('T')[0]

const { error } = await supabase.from('products').insert([{
  ...form,
  qty: parseInt(form.qty) || 0,
  price: parseInt(form.price) || 0,
  harvest_date: today
}])
    if (error) setMsg('❌ ' + error.message)
    else {
      setMsg('✅ Posted! Buyers can see it now.')
      setForm({ crop: '', farmer: '', phone: '', qty: '', price: '', loc: '', delivery: 'Pickup', note: '', harvest_date: '', cons: '', img: '', gcash_num: '', gcash_qr: '' })
      load()
    }
  }

  const locations = ['All', ...new Set(products.map(p => p.loc).filter(Boolean))]
  
  let filtered = products.filter(p => {
    const matchesSearch = (p.crop + ' ' + p.farmer + ' ' + p.loc).toLowerCase().includes(search.toLowerCase())
    const matchesLoc = filterLoc === 'All' || p.loc === filterLoc
    return matchesSearch && matchesLoc
  })
  if (sortBy === 'price-low') filtered = [...filtered].sort((a,b) => a.price - b.price)
  if (sortBy === 'price-high') filtered = [...filtered].sort((a,b) => b.price - a.price)

  const inputStyle = { padding: '10px 12px', borderRadius: '10px', border: '1px solid #ddd', width: '100%', fontSize: '14px', boxSizing: 'border-box' }

  return (
    <div style={{ fontFamily: 'Inter, system-ui, sans-serif', background: '#f6f8f3', minHeight: '100vh', margin: 0 }}>
      {/* HEADER */}
      <div style={{ background: 'linear-gradient(135deg, #1a7a3a, #2e9e4f)', color: 'white', padding: '28px 20px', textAlign: 'center' }}>
        <div style={{ fontSize: '48px' }}>🌾</div>
        <h1 style={{ margin: '5px 0', fontSize: '32px', letterSpacing: '-0.5px' }}>AniMarket</h1>
        <p style={{ margin: 0, opacity: 0.9 }}>Davao Farmers Market • Direct from Farm to You</p>
        <div style={{ marginTop: '14px', display: 'flex', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <span style={{ background: 'rgba(255,255,255,0.2)', padding: '5px 12px', borderRadius: '20px', fontSize: '13px' }}>🌱 {products.length} Crops Listed</span>
          <span style={{ background: 'rgba(255,255,255,0.2)', padding: '5px 12px', borderRadius: '20px', fontSize: '13px' }}>📍 Davao City</span>
          <span style={{ background: 'rgba(255,255,255,0.2)', padding: '5px 12px', borderRadius: '20px', fontSize: '13px' }}>💚 No Middleman</span>
        </div>
      </div>

      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '20px', display: 'grid', gridTemplateColumns: '340px 1fr', gap: '20px' }}>
        {/* FORM */}
        <form onSubmit={editingId ? updatePost : handleSubmit} style={{ background: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', height: 'fit-content', position: 'sticky', top: '20px' }}>
          <h3 style={{ margin: '0 0 4px' }}>🧑‍🌾 List Your Crop</h3>
          <p style={{ margin: '0 0 14px', fontSize: '13px', color: '#666' }}>Free for Davao farmers</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexDirection: 'column', gap: '10px' }}>
            <input style={inputStyle} placeholder="🥭 Crop Name - ex: Mangosteen" value={form.crop} onChange={e => setForm({...form, crop: e.target.value})} required />
            <div style={{ border: '1px dashed #ccc', borderRadius: '10px', padding: '10px', textAlign: 'center' }}>
  <label style={{ fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', color: '#1a7a3a' }}>
    {form.img ? '✅ Photo Uploaded - Tap to change' : '📸 Upload Crop Photo'}
    <input type="file" accept="image/*" onChange={uploadCropPhoto} style={{ display: 'none' }} />
  </label>
  {uploadingCrop && <p style={{ fontSize: '12px' }}>Uploading photo...</p>}
  {form.img && <img src={form.img} alt="Crop" style={{ width: '100%', height: '120px', objectFit: 'cover', marginTop: '8px', borderRadius: '8px' }} />}
</div>
            <input style={inputStyle} placeholder="👨 Farmer Name" value={form.farmer} onChange={e => setForm({...form, farmer: e.target.value})} required />
            <div style={{ display: 'flex', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', gap: '10px' }}>
              <input style={inputStyle} placeholder="📱 Phone" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} required />
              <input style={inputStyle} placeholder="📦 Qty (kg)" type="number" value={form.qty} onChange={e => setForm({...form, qty: e.target.value})} required />
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', gap: '10px' }}>
              <input style={inputStyle} placeholder="💰 Price / kg" type="number" value={form.price} onChange={e => setForm({...form, price: e.target.value})} required />
              <input style={inputStyle} placeholder="📍 Location" value={form.loc} onChange={e => setForm({...form, loc: e.target.value})} required />
            </div>

           
            <select style={inputStyle} value={form.delivery} onChange={e => setForm({...form, delivery: e.target.value})}>
              <option>Pickup</option><option>Delivery</option><option>Pickup or Delivery</option>
            </select>
            
            <input style={inputStyle} placeholder="💳 GCash Number (optional)" value={form.gcash_num} onChange={e => setForm({...form, gcash_num: e.target.value})} />
            <div style={{ border: '1px dashed #ccc', borderRadius: '10px', padding: '10px', textAlign: 'center' }}>
  <label style={{ fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' }}>
    {form.gcash_qr ? '✅ QR Uploaded - Tap to change' : '📷 Upload GCash QR (optional)'}
    <input type="file" accept="image/*" onChange={uploadQR} style={{ display: 'none' }} />
  </label>
  {uploadingQR && <p style={{ fontSize: '12px' }}>Uploading...</p>}
  {form.gcash_qr && <img src={form.gcash_qr} alt="GCash QR" style={{ width: '100px', height: '100px', objectFit: 'contain', marginTop: '8px', borderRadius: '8px' }} />}
</div>
            <input style={inputStyle} placeholder="📝 Note - ex: Fresh harvest, sweet" value={form.note} onChange={e => setForm({...form, note: e.target.value})} />
          </div>
          {editingId ? (
  <div style={{ display: 'flex', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', gap: '8px', marginTop: '14px' }}>
    <button onClick={updatePost} style={{ width: '100%', padding: '12px', background: '#ff9800', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', fontSize: '15px' }}>💾 Update Crop</button>
    <button onClick={() => { setEditingId(null); setForm({ crop: '', farmer: '', phone: '', qty: '', unit: 'kg', price: '', loc: '', gcash_num: '', gcash_qr: '', img: '' }) }} style={{ padding: '12px 16px', background: '#eee', border: 'none', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', fontSize: '15px' }}>Cancel</button>
  </div>
) : (
  <button onClick={handleSubmit} style={{ width: '100%', marginTop: '14px', padding: '12px', background: '#1a7a3a', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', fontSize: '15px' }}>+ Post Crop →</button>
)}
          {msg && <p style={{ textAlign: 'center', fontSize: '13px' }}>{msg}</p>}
        </form>

        {/* LIST */}
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', gap: '10px', marginBottom: '14px', flexWrap: 'wrap' }}>
            <input style={{ ...inputStyle, flex: 1, minWidth: '200px' }} placeholder="🔍 Search crop, farmer, location..." value={search} onChange={e => setSearch(e.target.value)} />
            <select style={{ ...inputStyle, width: 'auto' }} value={filterLoc} onChange={e => setFilterLoc(e.target.value)}>
              {locations.map(l => <option key={l} value={l}>{l === 'All' ? '📍 All Locations' : l}</option>)}
            </select>
            <select style={{ ...inputStyle, width: 'auto' }} value={sortBy} onChange={e => setSortBy(e.target.value)}>
              <option value="newest">Newest First</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>
          </div>

          {filtered.length === 0 && <div style={{ background: 'white', padding: '40px', textAlign: 'center', borderRadius: '16px' }}><div style={{ fontSize: '40px' }}>🌾</div><p>No crops found. Try another search.</p></div>}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '14px' }}>
            {filtered.map(p => (
              <div key={p.id} style={{ background: 'white', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
                {p.img ? (
  <img src={p.img} alt={p.crop} style={{ width: '100%', height: '180px', objectFit: 'cover', display: 'block' }} />
) : (
  <div style={{ background: '#eaf5ec', fontSize: '64px', textAlign: 'center', padding: '18px 0' }}>{getEmoji(p.crop)}</div>
)}
                <div style={{ padding: '14px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'start' }}>
                    <h3 style={{ margin: 0, textTransform: 'capitalize' }}>{p.crop}</h3>
                    <span style={{ background: '#eaf5ec', color: '#1a7a3a', padding: '3px 8px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold' }}>{p.delivery || 'Pickup'}</span>
                  </div>
                  <p style={{ margin: '6px 0', fontSize: '13px', color: '#666' }}>👨 {p.farmer} • 📍 {p.loc}</p>
                  <p style={{ margin: '2px 0', fontSize: '11px', color: '#888' }}>
  📅 Posted {p.harvest_date ? new Date(p.harvest_date).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Today'}
</p>
                  <p style={{ margin: '4px 0', fontSize: '13px', color: '#555' }}>📦 {p.qty} kg available</p>
                  {p.note && <p style={{ margin: '8px 0', fontSize: '13px', background: '#fff8e1', padding: '8px', borderRadius: '8px' }}>💬 "{p.note}"</p>}
                  <div style={{ display: 'flex', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
                    <div><span style={{ fontSize: '20px', fontWeight: 'bold', color: '#1a7a3a' }}>₱{p.price}</span><span style={{ fontSize: '12px', color: '#888' }}> / kg</span></div>
                   
<div style={{ display: 'flex', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', gap: '4px', marginTop: '12px', borderTop: '1px solid #eee', paddingTop: '10px' }}>

  <a href={`tel:${p.phone}`} style={{ flex: 1, minWidth: 0, display: 'flex', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '3px', background: '#1a7a3a', color: 'white', padding: '10px 4px 9px', borderRadius: '12px', textDecoration: 'none', cursor: 'pointer' }}>
    <span style={{ fontSize: '18px', lineHeight: '1' }}>📞</span>
    <span style={{ fontSize: '11px', fontWeight: 'bold', lineHeight: '1', whiteSpace: 'nowrap' }}>Call</span>
  </a>

  <a href={`sms:${p.phone}`} style={{ flex: 1.35, minWidth: 0, display: 'flex', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '3px', background: '#e8f5e9', color: '#1a7a3a', padding: '10px 6px 9px', borderRadius: '12px', textDecoration: 'none', cursor: 'pointer' }}>
    <span style={{ fontSize: '18px', lineHeight: '1' }}>💬</span>
    <span style={{ fontSize: '11px', fontWeight: 'bold', lineHeight: '1', whiteSpace: 'nowrap' }}>Message</span>
  </a>

  <a href={`sms:${p.phone}?body=${encodeURIComponent(`Hello ${p.farmer}, gusto ko mag-reserve og ${p.crop} - ₱${p.price}/kg. Pila ka kg available? - from AniMarket`)}`} style={{ flex: 1.35, minWidth: 0, display: 'flex', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '3px', background: '#ff9800', color: 'white', padding: '10px 6px 9px', borderRadius: '12px', textDecoration: 'none', cursor: 'pointer' }}>
    <span style={{ fontSize: '18px', lineHeight: '1' }}>🛒</span>
    <span style={{ fontSize: '11px', fontWeight: 'bold', lineHeight: '1', whiteSpace: 'nowrap' }}>Reserve</span>
  </a>

  <button onClick={() => startEdit(p)} style={{ flex: 1, minWidth: 0, display: 'flex', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '3px', background: '#fff3e0', color: '#e65100', border: 'none', padding: '10px 4px 9px', borderRadius: '12px', cursor: 'pointer' }}>
    <span style={{ fontSize: '18px', lineHeight: '1' }}>✏️</span>
    <span style={{ fontSize: '11px', fontWeight: 'bold', lineHeight: '1', whiteSpace: 'nowrap' }}>Edit</span>
  </button>

  <button onClick={() => deletePost(p.id)} style={{ flex: 1, minWidth: 0, display: 'flex', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '3px', background: '#ffebee', color: '#c62828', border: 'none', padding: '10px 4px 9px', borderRadius: '12px', cursor: 'pointer' }}>
    <span style={{ fontSize: '18px', lineHeight: '1' }}>🗑️</span>
    <span style={{ fontSize: '11px', fontWeight: 'bold', lineHeight: '1', whiteSpace: 'nowrap' }}>Delete</span>
  </button>

</div>
                  </div>
                  {(p.gcash_num || p.gcash_qr) && (
  <div style={{ marginTop: '12px', background: '#e8f5ff', padding: '10px', borderRadius: '10px' }}>
    <p style={{ margin: '0 0 6px', fontSize: '13px', fontWeight: 'bold', color: '#0077cc' }}>💳 Pay via GCash</p>
    {p.gcash_num && (
      <div style={{ display: 'flex', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <span style={{ fontSize: '13px' }}>{p.gcash_num}</span>
        <button onClick={() => { navigator.clipboard.writeText(p.gcash_num); alert('GCash number copied!') }} style={{ background: '#0077cc', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '15px', fontSize: '12px', cursor: 'pointer' }}>📋 Copy</button>
      </div>
    )}
        {p.gcash_qr && (
      showQR[p.id] ? (
        <div>
          <img src={p.gcash_qr} alt="GCash QR" style={{ width: '100%', maxHeight: '180px', objectFit: 'contain', marginTop: '8px', background: 'white', borderRadius: '8px' }} />
          <button onClick={() => setShowQR({ ...showQR, [p.id]: false })} style={{ background: '#eee', border: 'none', padding: '5px 10px', borderRadius: '15px', fontSize: '12px', cursor: 'pointer', marginTop: '6px', width: '100%' }}>🙈 Hide QR</button>
        </div>
      ) : (
        <button onClick={() => setShowQR({ ...showQR, [p.id]: true })} style={{ background: '#0077cc', color: 'white', border: 'none', padding: '8px 10px', borderRadius: '10px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', marginTop: '8px', width: '100%' }}>👁️ Show QR to Pay</button>
      )
    )}
    <p style={{ margin: '6px 0 0', fontSize: '11px', color: '#666' }}>Scan QR or send to number, then screenshot proof & send to farmer.</p>
  </div>
)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}