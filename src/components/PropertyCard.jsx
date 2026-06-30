import { Link } from 'react-router-dom'
import PropertyImage from './PropertyImage'

export default function PropertyCard({ property }) {
  const imageUrl = property.pictures?.[0]

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-100/50">
      <Link to={`/properties/${property.id}`} className="relative block aspect-[4/3] overflow-hidden">
        <PropertyImage
          src={imageUrl}
          alt={property.title || `Property ${property.id}`}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/50 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
        <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1 text-sm font-semibold text-slate-900 shadow-sm backdrop-blur-sm">
          ${property.rental_price}/mo
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold leading-snug text-slate-900 group-hover:text-indigo-700">
            <Link to={`/properties/${property.id}`}>{property.title || `Property ${property.id}`}</Link>
          </h2>
        </div>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500">{property.address}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            {property.property_type}
          </span>
          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-100">
            Unlock ${property.unlock_fee}
          </span>
        </div>
        <Link
          to={`/properties/${property.id}`}
          className="mt-5 inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 active:scale-[0.98]"
        >
          View details
        </Link>
      </div>
    </article>
  )
}
