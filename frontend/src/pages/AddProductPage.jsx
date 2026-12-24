import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Upload, X, AlertCircle, Send, Save, Eye } from 'lucide-react'
import { api, formatMoney } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export function AddProductPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [categories, setCategories] = useState([])
  const [images, setImages] = useState([])
  const [uploading, setUploading] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [form, setForm] = useState({
    title: '',
    category_id: '',
    description: '',
    condition: 'Like New',
    daily_price: '',
    weekly_price: '',
    security_deposit: '30',
    college_name: user?.college_name || 'MIT Campus',
    campus_location: user?.campus_location || 'North Quad · MIT Campus',
    pickup_instructions: '',
    available_from: '',
    available_to: '',
  })

  useEffect(() => {
    api.get('/products/categories').then((res) => {
      const list = res.data.categories || []
      setCategories(list)
      if (list.length) setForm((f) => ({ ...f, category_id: String(list[0].id) }))
    })
  }, [])

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <h2 className="font-display text-2xl text-navy">Sign in to list a product</h2>
        <Link to="/login" className="mt-4 inline-block px-5 py-2.5 rounded-xl bg-navy text-white text-sm font-semibold">Login</Link>
      </div>
    )
  }

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    setUploading(true)
    try {
      for (const file of files) {
        const fd = new FormData()
        fd.append('image', file)
        const res = await api.upload('/products/upload-image', fd)
        setImages((prev) => [...prev, res.data.image_url])
      }
      toast('Image(s) uploaded!', 'success')
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setUploading(false)
    }
  }

  const submitListing = async (submitForApproval) => {
    setSubmitting(true)
    try {
      await api.post('/products', {
        title: form.title,
        category_id: Number(form.category_id),
        description: form.description,
        condition: form.condition,
        daily_price: Number(form.daily_price),
        weekly_price: form.weekly_price ? Number(form.weekly_price) : null,
        security_deposit: Number(form.security_deposit || 0),
        college_name: form.college_name,
        campus_location: form.campus_location,
        pickup_instructions: form.pickup_instructions,
        available_from: form.available_from || null,
        available_to: form.available_to || null,
        image_urls: images.length ? images : ['/images/macbook-pro-14.png'],
        submit_for_approval: submitForApproval,
      })
      toast(submitForApproval ? 'Submitted for admin approval!' : 'Draft saved!', 'success')
      navigate('/dashboard?tab=listings')
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="font-display text-3xl text-navy">List Your Product</h1>
        <p className="text-sm text-ink-muted mt-1">Submitted listings are reviewed by campus admins before appearing in Explore Rentals.</p>
      </div>

      {!user.is_verified_student && user.role !== 'admin' && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-900">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Student Verification Required:</strong> Only verified students can publish rental listings.{' '}
            <Link to="/verification" className="underline font-semibold">Complete verification →</Link>
          </div>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          submitListing(true)
        }}
        className="bg-white rounded-3xl border border-surface-line shadow-card p-6 sm:p-8 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">Product Title</label>
            <input required minLength={3} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., Canon EOS R50 Kit" className="w-full rounded-xl border-surface-line text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Category</label>
            <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="w-full rounded-xl border-surface-line text-sm">
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Condition</label>
            <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })} className="w-full rounded-xl border-surface-line text-sm">
              <option>New</option>
              <option>Like New</option>
              <option>Good</option>
              <option>Fair</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea required minLength={10} rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe specs, included accessories, battery health, etc." className="w-full rounded-xl border-surface-line text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Daily Rental Price ($)</label>
            <input required type="number" step="0.5" min="0.5" value={form.daily_price} onChange={(e) => setForm({ ...form, daily_price: e.target.value })} className="w-full rounded-xl border-surface-line text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Weekly Price ($, Optional)</label>
            <input type="number" step="0.5" min="0" value={form.weekly_price} onChange={(e) => setForm({ ...form, weekly_price: e.target.value })} className="w-full rounded-xl border-surface-line text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Security Deposit ($)</label>
            <input required type="number" step="1" min="0" value={form.security_deposit} onChange={(e) => setForm({ ...form, security_deposit: e.target.value })} className="w-full rounded-xl border-surface-line text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">College / University</label>
            <input required value={form.college_name} onChange={(e) => setForm({ ...form, college_name: e.target.value })} className="w-full rounded-xl border-surface-line text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">Campus Pickup Location</label>
            <input required value={form.campus_location} onChange={(e) => setForm({ ...form, campus_location: e.target.value })} className="w-full rounded-xl border-surface-line text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">Pickup Instructions</label>
            <input value={form.pickup_instructions} onChange={(e) => setForm({ ...form, pickup_instructions: e.target.value })} placeholder="e.g., Lobby desk between 10 AM and 6 PM" className="w-full rounded-xl border-surface-line text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Available From (Optional)</label>
            <input type="date" value={form.available_from} onChange={(e) => setForm({ ...form, available_from: e.target.value })} className="w-full rounded-xl border-surface-line text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Available To (Optional)</label>
            <input type="date" value={form.available_to} onChange={(e) => setForm({ ...form, available_to: e.target.value })} className="w-full rounded-xl border-surface-line text-sm" />
          </div>
        </div>

        {/* Multi-image Upload */}
        <div>
          <label className="block text-xs font-semibold mb-2">Product Images (multiple allowed · PNG, JPG, WEBP)</label>
          <div className="flex flex-wrap gap-3">
            {images.map((url, idx) => (
              <div key={idx} className="relative w-24 h-20 rounded-xl overflow-hidden border border-surface-line">
                <img src={url} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                  className="absolute top-1 right-1 bg-navy/80 text-white rounded-full p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
            <label className="w-28 h-20 rounded-xl border-2 border-dashed border-surface-line hover:border-teal flex flex-col items-center justify-center cursor-pointer bg-surface-low transition-colors">
              <Upload className="w-4 h-4 text-teal" />
              <span className="text-[11px] font-semibold text-navy mt-1">{uploading ? 'Uploading...' : 'Add Photos'}</span>
              <input type="file" multiple accept=".png,.jpg,.jpeg,.webp" className="hidden" onChange={handleImageUpload} />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            disabled={submitting}
            onClick={() => submitListing(false)}
            className="px-5 py-2.5 rounded-xl border border-surface-line text-navy text-sm font-semibold inline-flex items-center gap-2 hover:border-navy"
          >
            <Save className="w-4 h-4" /> Save Draft
          </button>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-teal-soft text-teal-dark text-sm font-semibold inline-flex items-center gap-2"
          >
            <Eye className="w-4 h-4" /> Preview Listing
          </button>
          <motion.button
            whileTap={{ scale: 0.98 }}
            disabled={submitting}
            type="submit"
            className="ml-auto px-6 py-2.5 rounded-xl bg-navy hover:bg-navy-light text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Send className="w-4 h-4" /> {submitting ? 'Submitting...' : 'Submit for Approval'}
          </motion.button>
        </div>
      </form>

      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-4" onClick={() => setPreviewOpen(false)}>
          <div className="bg-white rounded-3xl max-w-md w-full p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
            <img src={images[0] || '/images/macbook-pro-14.png'} alt="" className="w-full aspect-[4/3] object-cover rounded-2xl bg-surface-low" />
            <div className="font-semibold text-lg text-navy">{form.title || 'Untitled Product'}</div>
            <div className="text-xs text-ink-muted">{form.campus_location} · {form.condition}</div>
            <div className="font-display text-2xl text-navy">{formatMoney(form.daily_price || 0)}/day</div>
            <p className="text-sm text-ink-muted">{form.description}</p>
            <button onClick={() => setPreviewOpen(false)} className="w-full py-2 rounded-xl bg-navy text-white text-sm font-semibold">Close Preview</button>
          </div>
        </div>
      )}
    </div>
  )
}
