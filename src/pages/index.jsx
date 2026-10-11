import Head from 'next/head'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/router'
import { ShoppingBag, MapPin, ChevronDown, User, LogOut, History, UserCircle2 } from 'lucide-react'
import Link from 'next/link'
import { supabase } from '../lib/supabase'
import MenuGrid from '../components/MenuGrid'
import OrderDrawer from '../components/OrderDrawer'
import PayStatus from '../components/PayStatus'
import ReviewSection from '../components/ReviewSection'
import PromoBanner from '../components/PromoBanner'
import BranchSelector from '../components/BranchSelector'
import AuthModal from '../components/AuthModal'
import Footer from '../components/Footer'
import { useCart } from '../context/CartContext'
import { useBranch } from '../context/BranchContext'
import { useAuth } from '../context/AuthContext'
import { isOpen as branchIsOpen, openHoursToday } from '../lib/businessHours'

export default function Home() {
  const [menuItems,   setMenuItems]   = useState([])
  const [categories,  setCategories]  = useState([])
  const [loading,     setLoading]     = useState(true)
  const [paidOrder,   setPaidOrder]   = useState(null)
  const [showAuth,    setShowAuth]    = useState(false)
  const [showAccMenu, setShowAccMenu] = useState(false)
  const router = useRouter()
  const prevBranchId = useRef(null)
  const accMenuRef   = useRef(null)

  // Close account menu on outside click
  useEffect(() => {
    function handleClick(e) {
      if (accMenuRef.current && !accMenuRef.current.contains(e.target)) {
        setShowAccMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const { totalItems, openDrawer, clearCart } = useCart()
  const { currentBranch, switchBranch, loading: branchLoading } = useBranch()
  const { customer, isLoggedIn, signOut } = useAuth()

  const [branchOpen, setBranchOpen] = useState(true)
  useEffect(() => {
    function check() { setBranchOpen(branchIsOpen(currentBranch?.business_hours)) }
    check()
    const id = setInterval(check, 60_000)
    return () => clearInterval(id)
  }, [currentBranch])

  // Auto-open sign-in modal when redirected from /orders as a guest
  useEffect(() => {
    if (router.query.signin === '1') {
      setShowAuth(true)
      router.replace('/', undefined, { shallow: true })
    }
  }, [router.query.signin])

  // Auto-open cart drawer when redirected back from reorder
  useEffect(() => {
    if (router.query.opencart === '1') {
      openDrawer()
      router.replace('/', undefined, { shallow: true })
    }
  }, [router.query.opencart])

  // Reload menu whenever branch changes
  useEffect(() => {
    if (!currentBranch) return
    setLoading(true)

    // Only clear cart when branch actually switches — NOT on initial mount
    // (reorder adds items before navigating back, we must not wipe them)
    if (prevBranchId.current && prevBranchId.current !== currentBranch.id) {
      clearCart()
    }
    prevBranchId.current = currentBranch.id

    async function loadMenu() {
      const [{ data: cats }, { data: items }] = await Promise.all([
        supabase
          .from('categories')
          .select('*')
          .eq('branch_id', currentBranch.id)
          .order('sort_order'),
        supabase
          .from('menu_items')
          .select('*')
          .eq('branch_id', currentBranch.id)
          .order('sort_order'),
      ])
      setCategories(cats ?? [])
      setMenuItems(items ?? [])
      setLoading(false)
    }

    loadMenu()
  }, [currentBranch])

  function handlePaymentSuccess(order) {
    setPaidOrder(order)
  }

  return (
    <>
      <Head>
        <title>{currentBranch ? `${currentBranch.name} · CapitalView Pizza` : 'CapitalView Pizza'}</title>
        <meta name="description" content="Fresh pizza, fast delivered. Order in 3 taps." />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#C41C1C" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="min-h-screen bg-brand-surface">
        {/* Top nav */}
        <header className="sticky top-0 z-30 bg-brand-dark">
          <div className="max-w-lg mx-auto flex items-center justify-between px-4 h-[60px]">
            {/* Logo + name */}
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-brand-primary flex items-center justify-center flex-shrink-0">
                <span className="text-white font-black text-base leading-none">CV</span>
              </div>
              <div>
                <p className="font-extrabold text-white text-[15px] leading-tight">CapitalView Pizza</p>
                {currentBranch && (
                  <button
                    onClick={switchBranch}
                    className="flex items-center gap-1 text-[11px] text-white/60 font-medium leading-tight"
                  >
                    <MapPin size={9} />
                    {currentBranch.name}
                    <ChevronDown size={9} />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Cart icon */}
              <button
                onClick={openDrawer}
                className="relative w-10 h-10 flex items-center justify-center rounded-full text-white/80 hover:text-white"
              >
                <ShoppingBag size={20} />
                {totalItems > 0 && (
                  <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-brand-primary rounded-full text-[10px] font-black text-white flex items-center justify-center">
                    {totalItems}
                  </span>
                )}
              </button>

              {/* Account icon */}
              {isLoggedIn ? (
                <div className="relative" ref={accMenuRef}>
                  <button
                    onClick={() => setShowAccMenu(v => !v)}
                    className="w-10 h-10 flex items-center justify-center rounded-full text-white/80 hover:text-white"
                  >
                    {customer.avatar_url ? (
                      <img src={customer.avatar_url} alt={customer.name} className="w-8 h-8 rounded-full object-cover" />
                    ) : (
                      <UserCircle2 size={22} />
                    )}
                  </button>
                  {showAccMenu && (
                    <div className="absolute right-0 top-[calc(100%+8px)] w-44 bg-white rounded-2xl shadow-elevated border border-brand-border overflow-hidden z-50">
                      <Link href="/profile" onClick={() => setShowAccMenu(false)}
                        className="flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-brand-dark hover:bg-brand-muted transition-colors">
                        <User size={15} className="text-brand-primary" />My Profile
                      </Link>
                      <Link href="/orders" onClick={() => setShowAccMenu(false)}
                        className="flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-brand-dark hover:bg-brand-muted transition-colors border-t border-brand-border">
                        <History size={15} className="text-brand-primary" />My Orders
                      </Link>
                      <button onClick={() => { signOut(); setShowAccMenu(false) }}
                        className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-brand-error hover:bg-red-50 transition-colors border-t border-brand-border">
                        <LogOut size={15} />Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => setShowAuth(true)}
                  className="w-10 h-10 flex items-center justify-center rounded-full text-white/80 hover:text-white"
                >
                  <User size={20} />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Hero banner */}
        <div className="max-w-lg mx-auto px-4 pt-4 pb-2">
          <div className="relative overflow-hidden rounded-[20px] min-h-[140px]"
            style={{ background: 'linear-gradient(135deg, #C41C1C 0%, #8B1212 100%)' }}>
            {/* Decorative food photo tint overlay */}
            <div className="absolute inset-0 opacity-20"
              style={{ background: 'radial-gradient(ellipse at 80% 50%, #F5C800 0%, transparent 70%)' }} />
            <div className="relative px-5 py-5 pr-36">
              <p className="text-[10px] font-black uppercase tracking-[0.15em] text-white/70 mb-1">
                {currentBranch?.name ?? 'Order Now'}
              </p>
              {branchOpen ? (
                <span className="inline-flex items-center gap-1 bg-brand-green/20 text-brand-green border border-brand-green/30 text-[10px] font-bold px-2 py-0.5 rounded-full mb-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-green" />Open now
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 bg-white/10 text-white/70 text-[10px] font-bold px-2 py-0.5 rounded-full mb-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-white/50" />Closed now
                </span>
              )}
              <h1 className="text-[26px] font-black leading-[1.1] text-white">
                Fresh Pizza,<br />Fast Delivered
              </h1>
              {currentBranch?.address && (
                <p className="text-[12px] text-white/70 mt-2 flex items-center gap-1">
                  <MapPin size={11} />
                  {currentBranch.address}
                </p>
              )}
            </div>
            {/* Right-side decorative circle */}
            <div className="absolute right-4 top-1/2 -translate-y-1/2 w-28 h-28 rounded-full bg-white/5 border border-white/10" />
            <div className="absolute right-8 top-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-white/5" />
          </div>
        </div>

        <PromoBanner />

        {/* Closed banner */}
        {!branchOpen && (
          <div className="max-w-lg mx-auto px-4 pt-3 pb-1">
            <div className="bg-brand-primary rounded-[16px] px-5 py-4 text-white">
              <p className="font-black text-lg leading-tight">We are currently closed 🔒</p>
              {openHoursToday(currentBranch?.business_hours) ? (
                <p className="text-sm text-white/90 mt-1 font-semibold">
                  Today&apos;s hours: {openHoursToday(currentBranch?.business_hours)}
                </p>
              ) : (
                <p className="text-sm text-white/90 mt-1 font-semibold">Closed today.</p>
              )}
              <p className="text-xs text-white/70 mt-1">Ordering will be available when the branch opens.</p>
            </div>
          </div>
        )}

        {/* Menu */}
        <main className="max-w-lg mx-auto">
          <MenuGrid
            menuItems={menuItems}
            categories={categories}
            loading={loading || branchLoading}
            disabled={!branchOpen}
          />
        </main>

        <ReviewSection />

        <Footer />
      </div>

      {/* Branch selector overlay */}
      <BranchSelector />

      {/* Checkout drawer */}
      <OrderDrawer onPaymentSuccess={handlePaymentSuccess} />

      {/* Success overlay */}
      {paidOrder && (
        <PayStatus order={paidOrder} onDismiss={() => setPaidOrder(null)} />
      )}

      {/* Auth modal */}
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
    </>
  )
}
