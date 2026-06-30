import { useEffect, useMemo, useState } from 'react'
import api from '../services/api'

const emptyForm = {
  title: '',
  property_type: 'Apartment',
  description: '',
  address: '',
  rental_price: '',
  unlock_fee: '4.99',
  pictures: '',
  is_available: true,
  unlock_required: true,
}

export default function LandlordDashboard() {
  const [properties, setProperties] = useState([])
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [activeTab, setActiveTab] = useState('properties')
  const [profileForm, setProfileForm] = useState({
    company_name: '',
    phone_number: '',
    about: '',
  })
  const [editingProfile, setEditingProfile] = useState(false)

  const loadDashboard = () => {
    setLoading(true)
    api.get('/landlords/dashboard/')
      .then((response) => {
        setProperties(response.data.properties || [])
        setProfile(response.data.profile || {})
        setProfileForm({
          company_name: response.data.profile?.company_name || '',
          phone_number: response.data.profile?.phone_number || '',
          about: response.data.profile?.about || '',
        })
      })
      .catch(() => {
        setError('Unable to load your dashboard.')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const handleProfileChange = (event) => {
    const { name, value } = event.target
    setProfileForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  const resetForm = () => {
    setForm(emptyForm)
    setEditingId(null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    setSubmitting(true)

    const payload = {
      ...form,
      rental_price: Number(form.rental_price),
      unlock_fee: Number(form.unlock_fee),
      pictures: form.pictures.split(',').map((item) => item.trim()).filter(Boolean),
    }

    try {
      if (editingId) {
        await api.patch(`/landlords/properties/${editingId}/`, payload)
        setSuccess('Property updated successfully.')
      } else {
        await api.post('/landlords/properties/', payload)
        setSuccess('Property added successfully.')
      }
      resetForm()
      loadDashboard()
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to save property.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleProfileSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    setSubmitting(true)

    try {
      await api.patch('/landlords/profile/', profileForm)
      setSuccess('Profile updated successfully.')
      setEditingProfile(false)
      loadDashboard()
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to save profile.')
    } finally {
      setSubmitting(false)
    }
  }

  const startEdit = (property) => {
    setActiveTab('properties')
    setEditingId(property.id)
    setForm({
      title: property.title || '',
      property_type: property.property_type || 'Apartment',
      description: property.description || '',
      address: property.address || '',
      rental_price: property.rental_price?.toString() || '',
      unlock_fee: property.unlock_fee?.toString() || '4.99',
      pictures: (property.pictures || []).join(', '),
      is_available: property.is_available ?? true,
      unlock_required: property.unlock_required ?? true,
    })
  }

  const pictureURLs = useMemo(() => form.pictures.split(',').map((item) => item.trim()).filter(Boolean), [form.pictures])
  const formTitle = useMemo(() => (editingId ? 'Update property' : 'Add a new property'), [editingId])

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-lg shadow-slate-200/30">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-600">Landlord workspace</p>
        <h1 className="mt-3 text-3xl font-semibold text-slate-900">Manage your business</h1>
        <p className="mt-2 text-slate-600">Update your profile, add new listings, and keep your rentals visible.</p>
      </div>

      {error && <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {success && <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{success}</div>}

      <div className="rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex border-b border-slate-200">
          <button
            onClick={() => setActiveTab('properties')}
            className={`flex-1 px-4 py-4 text-sm font-medium ${
              activeTab === 'properties'
                ? 'border-b-2 border-indigo-600 text-indigo-600'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Properties
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            className={`flex-1 px-4 py-4 text-sm font-medium ${
              activeTab === 'profile'
                ? 'border-b-2 border-indigo-600 text-indigo-600'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Profile
          </button>
        </div>

        {activeTab === 'properties' && (
          <div className="p-6">
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
              <section>
                <div className="flex items-center justify-between gap-3 mb-6">
                  <h2 className="text-xl font-semibold text-slate-900">{formTitle}</h2>
                  {editingId ? (
                    <button type="button" onClick={resetForm} className="text-sm text-indigo-600">Cancel edit</button>
                  ) : null}
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-700">Title</label>
                      <input name="title" value={form.title} onChange={handleChange} className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3" required />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700">Property type</label>
                      <select name="property_type" value={form.property_type} onChange={handleChange} className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3">
                        <option>Apartment</option>
                        <option>Studio</option>
                        <option>Townhouse</option>
                        <option>House</option>
                        <option>Loft</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700">Description</label>
                    <textarea name="description" value={form.description} onChange={handleChange} rows="4" className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3" required />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700">Address</label>
                    <input name="address" value={form.address} onChange={handleChange} className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3" required />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-700">Rental price</label>
                      <input name="rental_price" type="number" step="0.01" value={form.rental_price} onChange={handleChange} className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3" required />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700">Unlock fee</label>
                      <input name="unlock_fee" type="number" step="0.01" value={form.unlock_fee} onChange={handleChange} className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3" required />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700">Picture URLs (comma separated)</label>
                    <textarea name="pictures" value={form.pictures} onChange={handleChange} rows="3" className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 font-mono text-xs" placeholder="https://example.com/image1.jpg, https://example.com/image2.jpg" />
                  </div>

                  {pictureURLs.length > 0 && (
                    <div>
                      <p className="mb-3 text-sm font-medium text-slate-700">Image preview</p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {pictureURLs.map((url, idx) => (
                          <div key={idx} className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                            <img src={url} alt={`Preview ${idx + 1}`} className="h-40 w-full object-cover" onError={(e) => (e.target.src = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 400 300%22%3E%3Crect fill=%22%23e2e8f0%22 width=%22400%22 height=%22300%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 font-size=%2220%22 fill=%22%239ca3af%22 text-anchor=%22middle%22 dominant-baseline=%22middle%22%3EImage not found%3C/text%3E%3C/svg%3E')} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-4">
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input type="checkbox" name="is_available" checked={form.is_available} onChange={handleChange} />
                      Available for rent
                    </label>
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input type="checkbox" name="unlock_required" checked={form.unlock_required} onChange={handleChange} />
                      Require unlock for landlord details
                    </label>
                  </div>

                  <button type="submit" disabled={submitting} className="w-full rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:bg-slate-400">
                    {submitting ? 'Saving...' : editingId ? 'Update property' : 'Add property'}
                  </button>
                </form>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-slate-900 mb-6">Your listings</h2>
                {loading ? (
                  <p className="text-slate-600">Loading your properties...</p>
                ) : properties.length === 0 ? (
                  <p className="text-slate-600">You have not added any properties yet.</p>
                ) : (
                  <div className="space-y-4">
                    {properties.map((property) => (
                      <div key={property.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-semibold text-slate-900">{property.title || `Property ${property.id}`}</h3>
                            <p className="mt-1 text-sm text-slate-600">{property.address}</p>
                            <p className="mt-2 text-sm text-slate-500">${property.rental_price} • {property.property_type}</p>
                          </div>
                          <button type="button" onClick={() => startEdit(property)} className="text-sm font-semibold text-indigo-600 whitespace-nowrap">Edit</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="p-6">
            <div className="mx-auto max-w-2xl">
              {!editingProfile ? (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <h2 className="text-lg font-semibold text-slate-900">Business information</h2>
                      <button type="button" onClick={() => setEditingProfile(true)} className="text-sm font-semibold text-indigo-600">Edit</button>
                    </div>
                    <div className="space-y-4 text-sm">
                      <div>
                        <p className="text-slate-500">Company name</p>
                        <p className="mt-1 text-slate-900">{profile?.company_name || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Phone number</p>
                        <p className="mt-1 text-slate-900">{profile?.phone_number || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">About</p>
                        <p className="mt-1 text-slate-900">{profile?.about || 'Not provided'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleProfileSubmit} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Company name</label>
                    <input name="company_name" value={profileForm.company_name} onChange={handleProfileChange} className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Phone number</label>
                    <input name="phone_number" value={profileForm.phone_number} onChange={handleProfileChange} className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">About</label>
                    <textarea name="about" value={profileForm.about} onChange={handleProfileChange} rows="4" className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3" />
                  </div>
                  <div className="flex gap-3">
                    <button type="submit" disabled={submitting} className="flex-1 rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:bg-slate-400">
                      {submitting ? 'Saving...' : 'Save profile'}
                    </button>
                    <button type="button" onClick={() => setEditingProfile(false)} className="flex-1 rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
