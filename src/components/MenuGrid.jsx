import Image from 'next/image'
import { useState } from 'react'
import { useRouter } from 'next/router'
import { Plus, Minus, UtensilsCrossed, Clock, ArrowLeft } from 'lucide-react'
import { useCart } from '../context/CartContext'

function formatGHS(amount) {
  return `GH₵ ${Number(amount).toFixed(2)}`
}

// ── Image placeholder for menu items ────────────────────────────
function ItemImagePlaceholder({ name }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-brand-muted to-brand-cream gap-1">
      <UtensilsCrossed size={28} className="text-brand-primary opacity-40" />
      <span className="text-[10px] text-brand-primary/50 font-semibold text-center px-2 leading-tight">
        {name}
      </span>
    </div>
  )
}

// ── Category card ────────────────────────────────────────────────
function CategoryCard({ cat, itemCount, onClick }) {
  const [imgError, setImgError] = useState(false)
  const hasImage = cat.image && !imgError

  return (
    <button
      onClick={onClick}
      className="relative rounded-[20px] overflow-hidden aspect-[4/3] bg-brand-muted active:scale-[0.97] transition-transform text-left shadow-card"
    >
      {hasImage ? (
        <Image
          src={cat.image}
          alt={cat.name}
          fill
          className="object-cover"
          sizes="(max-width: 640px) 50vw, 33vw"
          onError={() => setImgError(true)}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-brand-primary/10 to-brand-secondary/20">
          <UtensilsCrossed size={32} className="text-brand-primary opacity-30" />
        </div>
      )}
      {/* Bottom gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
      {/* Text */}
      <div className="absolute bottom-0 left-0 right-0 px-3 pb-3">
        <p className="font-bold text-white text-sm leading-tight drop-shadow">{cat.name}</p>
        <p className="text-white/70 text-[11px] font-medium">{itemCount} item{itemCount !== 1 ? 's' : ''}</p>
      </div>
    </button>
  )
}

// ── Individual menu item card (unchanged from before) ────────────
function MenuCard({ item, disabled }) {
  const { addItem, decrement, items } = useCart()
  const cartItem = items.find(i => i.id === item.id)
  const qty = cartItem?.quantity ?? 0
  const [imgError, setImgError] = useState(false)

  const hasImage = item.image && !imgError
  const unavailable = !item.is_available || disabled

  return (
    <div className={`bg-white rounded-[20px] overflow-hidden shadow-card flex flex-col transition-transform ${unavailable ? 'opacity-70' : 'active:scale-[0.97]'}`}>
      <div className="relative w-full aspect-[4/3] bg-brand-muted">
        {hasImage ? (
          <Image
            src={item.image}
            alt={item.name}
            fill
            className={`object-cover ${unavailable ? 'grayscale' : ''}`}
            sizes="(max-width: 640px) 50vw, 33vw"
            onError={() => setImgError(true)}
          />
        ) : (
          <ItemImagePlaceholder name={item.name} />
        )}
        {unavailable ? (
          <span className="absolute top-2 left-2 bg-brand-dark/80 text-white text-[10px] font-bold px-2.5 py-1 rounded-full">
            Out of Stock
          </span>
        ) : item.is_popular && (
          <span className="absolute top-2 left-2 bg-brand-secondary text-brand-dark text-[10px] font-black px-2.5 py-1 rounded-full">
            Popular
          </span>
        )}
      </div>

      <div className="p-3 flex flex-col gap-1 flex-1">
        <h3 className="font-bold text-brand-dark text-sm leading-tight">{item.name}</h3>
        {item.description && (
          <p className="text-xs text-brand-text-subtle leading-snug line-clamp-2">{item.description}</p>
        )}
        {item.wait_time_minutes && (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-brand-text-subtle mt-0.5">
            <Clock size={10} />~{item.wait_time_minutes} min
          </span>
        )}
        <p className={`font-extrabold text-base mt-auto pt-1 ${unavailable ? 'text-brand-text-subtle' : 'text-brand-primary'}`}>
          {formatGHS(item.price)}
        </p>
      </div>

      <div className="px-3 pb-3">
        {unavailable ? (
          <div className="w-full flex items-center justify-center bg-brand-muted text-brand-text-subtle font-bold rounded-[12px] py-2.5 text-xs">
            Unavailable
          </div>
        ) : qty === 0 ? (
          <button
            onClick={() => addItem(item)}
            className="w-full flex items-center justify-center gap-1.5 bg-brand-primary text-white font-bold rounded-[12px] py-2.5 text-sm shadow-button active:opacity-90 transition-opacity"
          >
            <Plus size={16} strokeWidth={3} />
            Add
          </button>
        ) : (
          <div className="flex items-center justify-between bg-brand-muted rounded-[12px] px-2 py-1.5">
            <button
              onClick={() => decrement(item.id)}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-white shadow-sm active:bg-gray-100"
            >
              <Minus size={14} strokeWidth={3} />
            </button>
            <span className="font-extrabold text-brand-dark text-base w-6 text-center">{qty}</span>
            <button
              onClick={() => addItem(item)}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-brand-primary text-white shadow-sm active:opacity-90"
            >
              <Plus size={14} strokeWidth={3} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Cart floating bar ────────────────────────────────────────────
function CartBar({ totalItems, totalAmount }) {
  const router = useRouter()
  if (totalItems === 0) return null
  return (
    <div className="fixed bottom-0 left-0 right-0 px-4 pb-4 pt-2 bg-transparent pointer-events-none z-40">
      <button
        onClick={() => router.push('/checkout')}
        className="pointer-events-auto w-full max-w-lg mx-auto flex items-center justify-between bg-brand-dark text-white font-bold rounded-[20px] px-5 py-4 shadow-drawer active:opacity-95 transition-opacity"
      >
        <span className="bg-brand-primary rounded-lg px-2.5 py-0.5 text-sm font-black text-white">
          {totalItems}
        </span>
        <span className="text-base font-bold">View Order</span>
        <span className="text-brand-secondary font-extrabold">
          GH₵ {totalAmount.toFixed(2)} →
        </span>
      </button>
      <p className="text-center text-[10px] text-brand-text-subtle mt-1.5 pointer-events-none">
        Delivery fee not included
      </p>
    </div>
  )
}

// ── Main export ──────────────────────────────────────────────────
export default function MenuGrid({ menuItems, categories, loading, disabled }) {
  const { totalItems, totalAmount } = useCart()
  const [selectedCat, setSelectedCat] = useState(null)

  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="bg-brand-muted rounded-2xl animate-pulse aspect-[3/4]" />
        ))}
      </div>
    )
  }

  // Build category list with item counts (only show cats that have items)
  const grouped = categories.map(cat => ({
    ...cat,
    items: menuItems.filter(item => item.category_id === cat.id),
  })).filter(cat => cat.items.length > 0)

  // ── Items view (when a category is selected) ─────────────────
  if (selectedCat) {
    const cat   = grouped.find(c => c.id === selectedCat)
    const items = cat?.items ?? []

    return (
      <div className="pb-32">
        {/* Category header + back */}
        <div className="flex items-center gap-3 px-4 py-3 sticky top-[60px] bg-brand-surface z-10 border-b border-brand-border">
          <button
            onClick={() => setSelectedCat(null)}
            className="w-9 h-9 rounded-full bg-brand-muted flex items-center justify-center flex-shrink-0 active:bg-brand-border transition-colors"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h2 className="font-bold text-brand-dark text-base leading-tight">{cat?.name}</h2>
            <p className="text-[11px] text-brand-text-subtle">{items.length} item{items.length !== 1 ? 's' : ''}</p>
          </div>
        </div>

        {/* Section heading */}
        <div className="px-4 pt-4 pb-2">
          <h3 className="font-black text-brand-dark text-xl">Fresh off the grill.</h3>
          <p className="text-sm text-brand-text-subtle mt-0.5">Made to order. Pick your favourites.</p>
        </div>

        {/* Items grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 px-4 pt-1">
          {items.map(item => (
            <MenuCard key={item.id} item={item} disabled={disabled} />
          ))}
        </div>

        <CartBar totalItems={totalItems} totalAmount={totalAmount} />
      </div>
    )
  }

  // ── Category grid view (default) ─────────────────────────────
  return (
    <div className="pb-32">
      <div className="px-4 pt-5 pb-2">
        <h2 className="font-black text-brand-dark text-xl">What would you like?</h2>
        <p className="text-sm text-brand-text-subtle mt-0.5">Pick a category</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 px-4">
        {grouped.map(cat => (
          <CategoryCard
            key={cat.id}
            cat={cat}
            itemCount={cat.items.length}
            onClick={() => setSelectedCat(cat.id)}
          />
        ))}
      </div>

      <CartBar totalItems={totalItems} totalAmount={totalAmount} />
    </div>
  )
}
