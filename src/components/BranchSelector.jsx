import { useState } from 'react'
import { MapPin, ChevronRight, Search, X } from 'lucide-react'
import { useBranch } from '../context/BranchContext'

export default function BranchSelector() {
  const { branches, showSelector, selectBranch, currentBranch, closeSelector } = useBranch()
  const [query, setQuery] = useState('')

  if (!showSelector) return null

  const filtered = branches.filter(b =>
    b.name.toLowerCase().includes(query.toLowerCase()) ||
    b.address?.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <div className="fixed inset-0 z-[60] bg-brand-dark flex items-end sm:items-center justify-center">
      <div className="w-full max-w-lg max-h-[100dvh] flex flex-col bg-brand-cream rounded-t-3xl sm:rounded-3xl animate-slide-up sm:animate-fade-in">

        {/* Header */}
        <div className="px-5 sm:px-6 pt-5 sm:pt-6 pb-3 sm:pb-4 text-center relative flex-shrink-0">
          {/* Close button — only shown when switching, not on first pick */}
          {currentBranch && (
            <button
              onClick={closeSelector}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 transition-colors"
              aria-label="Close"
            >
              <X size={16} />
            </button>
          )}
          <img src="/logo.png" alt="New York Shawarma" className="w-12 h-12 sm:w-14 sm:h-14 object-contain mx-auto mb-2 sm:mb-4" />
          <h1 className="text-xl sm:text-2xl font-extrabold text-brand-dark leading-tight text-balance">
            {currentBranch ? 'Choose your branch' : 'Welcome to New York Shawarma!'}
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Select your nearest branch to see the menu and place your order.
          </p>

          {/* Search bar */}
          <div className="relative mt-4">
            <Search
              size={16}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search branch or area…"
              className="w-full bg-white border-2 border-gray-200 rounded-xl pl-10 pr-10 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary transition-colors"
              autoFocus={branches.length > 3}
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>

        {/* Branch list */}
        <div className="px-4 sm:px-5 pb-6 sm:pb-8 space-y-3 min-h-0 overflow-y-auto safe-bottom">
          {filtered.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-400 font-semibold text-sm">No branch found for &ldquo;{query}&rdquo;</p>
              <button onClick={() => setQuery('')} className="text-brand-primary text-xs font-bold mt-2">
                Clear search
              </button>
            </div>
          ) : (
            filtered.map(branch => (
              <button
                key={branch.id}
                onClick={() => selectBranch(branch)}
                className={`w-full flex items-center gap-3 sm:gap-4 bg-white rounded-2xl px-4 sm:px-5 py-3 sm:py-4 shadow-sm border-2 active:border-brand-primary transition-all text-left ${branch.id === currentBranch?.id ? 'border-brand-primary' : 'border-transparent'}`}
              >
                <div className="w-11 h-11 rounded-xl bg-brand-muted flex items-center justify-center flex-shrink-0">
                  <MapPin size={20} className="text-brand-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-extrabold text-brand-dark text-base leading-tight">
                    {branch.name}
                  </p>
                  {branch.address && (
                    <p className="text-xs text-gray-400 mt-0.5 truncate">{branch.address}</p>
                  )}
                </div>
                <ChevronRight size={18} className="text-gray-300 flex-shrink-0" />
              </button>
            ))
          )}

          <p className="text-center text-xs text-gray-400 pt-2">
            More branches coming soon 🚀
          </p>
        </div>
      </div>
    </div>
  )
}
