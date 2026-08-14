import { useEffect, useMemo, useRef, useState } from 'react'
import api from '../services/api'
import PropertyImage from '../components/PropertyImage'

const emptyForm = {
  title: '',
  property_type: 'Apartment',
  description: '',
  address: '',
  rental_price: '',
  is_available: true,
}

const PROPERTY_TYPE_SUGGESTIONS = ['Apartment', 'Studio', 'Townhouse', 'House', 'Loft', 'Cottage', 'Room']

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
  const [uploadingImages, setUploadingImages] = useState(false)
  const fileInputRef = useRef(null)

  const loadDashboard = () => {
    setLoading(true)
    return api.get('/landlords/dashboard/')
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

  useEffect(() => {
    if (!success && !error) return
    const timer = setTimeout(() => {
      setSuccess('')
      setError('')
    }, 4000)
    return () => clearTimeout(timer)
  }, [success, error])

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
      title: form.title,
      property_type: form.property_type,
      description: form.description,
      address: form.address,
      rental_price: Number(form.rental_price),
      is_available: form.is_available,
    }

    try {
      if (editingId) {
        await api.patch(`/landlords/property/${editingId}/update/`, payload)
        setSuccess('Property updated successfully.')
        resetForm()
        loadDashboard()
      } else {
        const res = await api.post('/landlords/property/create/', payload)
        setSuccess('Property added. Now add some photos below.')
        // Stay in "edit" mode for the newly created property so photos can
        // be attached right away — the upload endpoint needs a real property id.
        setEditingId(res.data.id)
        loadDashboard()
      }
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
      is_available: property.is_available ?? true,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleImageUpload = async (event) => {
    const files = event.target.files
    if (!editingId || !files?.length) return

    setUploadingImages(true)
    setError('')

    const formData = new FormData()
    Array.from(files).forEach((file) => formData.append('images', file))

    try {
      await api.post(`/properties/${editingId}/images/upload/`, formData)
      setSuccess('Photos uploaded.')
      loadDashboard()
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to upload photos.')
    } finally {
      setUploadingImages(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const formTitle = useMemo(() => (editingId ? 'Update property' : 'Add a new property'), [editingId])
  const editingProperty = useMemo(
    () => properties.find((p) => p.id === editingId),
    [properties, editingId],
  )
  const availableCount = useMemo(() => properties.filter((p) => p.is_available).length, [properties])

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-linear-to-br from-slate-900 via-slate-900 to-indigo-950 p-8 shadow-xl shadow-slate-300/40">
        <div className="relative">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-300">Landlord workspace</p>
          <h1 className="mt-3 text-3xl font-semibold text-white">
            {profile?.company_name ? `Welcome back, ${profile.company_name}` : 'Manage your business'}
          </h1>
          <p className="mt-2 max-w-xl text-slate-300">
            Update your profile, list new rentals, and add photos so tenants can picture themselves living there.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <div className="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-sm">
              <p className="text-xs uppercase tracking-wide text-slate-300">Listings</p>
              <p className="mt-1 text-2xl font-semibold text-white">{properties.length}</p>
            </div>
            <div className="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-sm">
              <p className="text-xs uppercase tracking-wide text-slate-300">Available now</p>
              <p className="mt-1 text-2xl font-semibold text-white">{availableCount}</p>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span className="mt-0.5">⚠</span>
          {error}
        </div>
      )}
      {success && (
        <div className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <span className="mt-0.5">✓</span>
          {success}
        </div>
      )}

      <div className="rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex border-b border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('properties')}
            className={`flex-1 px-4 py-4 text-sm font-medium transition ${
              activeTab === 'properties'
                ? 'border-b-2 border-indigo-600 text-indigo-600'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Properties
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`flex-1 px-4 py-4 text-sm font-medium transition ${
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
                <div className="mb-6 flex items-center justify-between gap-3">
                  <h2 className="text-xl font-semibold text-slate-900">{formTitle}</h2>
                  {editingId && (
                    <button type="button" onClick={resetForm} className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                      Cancel edit
                    </button>
                  )}
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-700">Title</label>
                      <input
                        name="title"
                        value={form.title}
                        onChange={handleChange}
                        className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700">Property type</label>
                      <input
                        name="property_type"
                        list="property-type-suggestions"
                        value={form.property_type}
                        onChange={handleChange}
                        className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        required
                      />
                      <datalist id="property-type-suggestions">
                        {PROPERTY_TYPE_SUGGESTIONS.map((type) => (
                          <option key={type} value={type} />
                        ))}
                      </datalist>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700">Description</label>
                    <textarea
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      rows="4"
                      className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700">Address</label>
                    <input
                      name="address"
                      value={form.address}
                      onChange={handleChange}
                      className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700">Rental price (USD / month)</label>
                    <input
                      name="rental_price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.rental_price}
                      onChange={handleChange}
                      className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                      required
                    />
                  </div>

                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      name="is_available"
                      checked={form.is_available}
                      onChange={handleChange}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    Available for rent
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {submitting ? 'Saving…' : editingId ? 'Update property' : 'Add property'}
                  </button>
                </form>

                {editingId && (
                  <div className="mt-6 rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/40 p-5">
                    <p className="text-sm font-semibold text-slate-900">Photos</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Listings with real photos get unlocked far more often. Upload a few — you can add more anytime.
                    </p>

                    {editingProperty?.images?.length > 0 && (
                      <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
                        {editingProperty.images.map((img) => (
                          <div key={img.id} className="aspect-square overflow-hidden rounded-xl border border-slate-200 bg-white">
                            <PropertyImage src={img.image} alt="" className="h-full w-full object-cover" />
                          </div>
                        ))}
                      </div>
                    )}

                    <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleImageUpload}
                        disabled={uploadingImages}
                        className="hidden"
                      />
                      {uploadingImages ? 'Uploading…' : 'Choose photos to upload'}
                    </label>
                  </div>
                )}
              </section>

              <section>
                <h2 className="mb-6 text-xl font-semibold text-slate-900">Your listings</h2>
                {loading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-100" />
                    ))}
                  </div>
                ) : properties.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
                    <p className="text-slate-600">You haven't added any properties yet.</p>
                    <p className="mt-1 text-sm text-slate-400">Use the form to list your first rental.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {properties.map((property) => {
                      const thumb = property.images?.[0]?.image
                      return (
                        <div
                          key={property.id}
                          className={`flex gap-4 rounded-2xl border p-4 transition ${
                            editingId === property.id
                              ? 'border-indigo-300 bg-indigo-50/50 ring-1 ring-indigo-100'
                              : 'border-slate-200 bg-slate-50'
                          }`}
                        >
                          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-200">
                            <PropertyImage src={thumb} alt="" className="h-full w-full object-cover" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h3 className="truncate font-semibold text-slate-900">
                                  {property.title || `Property ${property.id}`}
                                </h3>
                                <p className="mt-0.5 truncate text-sm text-slate-600">{property.address}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => startEdit(property)}
                                className="shrink-0 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                              >
                                Edit
                              </button>
                            </div>
                            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                              <span className="font-semibold text-slate-900">${property.rental_price}</span>
                              <span className="text-slate-400">•</span>
                              <span className="text-slate-500">{property.property_type}</span>
                              <span
                                className={`ml-auto rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                  property.is_available
                                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100'
                                    : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                {property.is_available ? 'Available' : 'Unavailable'}
                              </span>
                            </div>
                          </div>
                        </div>
                      )
                    })}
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
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold text-slate-900">Business information</h2>
                    <button
                      type="button"
                      onClick={() => setEditingProfile(true)}
                      className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      Edit
                    </button>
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
                      <p className="mt-1 whitespace-pre-line text-slate-900">{profile?.about || 'Not provided'}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleProfileSubmit} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Company name</label>
                    <input
                      name="company_name"
                      value={profileForm.company_name}
                      onChange={handleProfileChange}
                      className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Phone number</label>
                    <input
                      name="phone_number"
                      value={profileForm.phone_number}
                      onChange={handleProfileChange}
                      className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">About</label>
                    <textarea
                      name="about"
                      value={profileForm.about}
                      onChange={handleProfileChange}
                      rows="4"
                      className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      {submitting ? 'Saving…' : 'Save profile'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingProfile(false)}
                      className="flex-1 rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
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