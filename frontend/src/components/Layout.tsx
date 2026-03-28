import { Outlet, Link, useNavigate } from 'react-router-dom'
import { Download, LogOut, User, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { useAuthStore } from '../store/authStore'

export default function Layout() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navbar */}
      <nav className="bg-gray-900 border-b border-gray-800 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-xl font-bold text-brand-500">
            <Download size={22} />
            VideoDown
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-6">
            <Link to="/" className="text-gray-300 hover:text-white transition-colors">Home</Link>
            <Link to="/pricing" className="text-gray-300 hover:text-white transition-colors">Pricing</Link>
            {user ? (
              <>
                <Link to="/dashboard" className="flex items-center gap-1 text-gray-300 hover:text-white transition-colors">
                  <User size={16} />
                  {user.email.split('@')[0]}
                  {user.is_premium && (
                    <span className="ml-1 text-xs bg-yellow-500 text-black px-1.5 py-0.5 rounded-full font-bold">PRO</span>
                  )}
                </Link>
                <button onClick={handleLogout} className="flex items-center gap-1 text-gray-400 hover:text-red-400 transition-colors">
                  <LogOut size={16} />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-gray-300 hover:text-white transition-colors">Login</Link>
                <Link to="/register" className="btn-primary py-2 px-4 text-sm">Sign Up Free</Link>
              </>
            )}
          </div>

          {/* Mobile toggle */}
          <button className="md:hidden text-gray-400" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden bg-gray-900 border-t border-gray-800 px-4 py-4 flex flex-col gap-4">
            <Link to="/" onClick={() => setMenuOpen(false)} className="text-gray-300">Home</Link>
            <Link to="/pricing" onClick={() => setMenuOpen(false)} className="text-gray-300">Pricing</Link>
            {user ? (
              <>
                <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="text-gray-300">Dashboard</Link>
                <button onClick={() => { handleLogout(); setMenuOpen(false) }} className="text-red-400 text-left">Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMenuOpen(false)} className="text-gray-300">Login</Link>
                <Link to="/register" onClick={() => setMenuOpen(false)} className="btn-primary text-center">Sign Up Free</Link>
              </>
            )}
          </div>
        )}
      </nav>

      {/* Main */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 border-t border-gray-800 py-8">
        <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4 text-gray-500 text-sm">
          <div className="flex items-center gap-2">
            <Download size={16} className="text-brand-500" />
            <span>VideoDown © 2024</span>
          </div>
          <div className="flex gap-6">
            <Link to="/pricing" className="hover:text-gray-300 transition-colors">Pricing</Link>
            <a href="#" className="hover:text-gray-300 transition-colors">Terms</a>
            <a href="#" className="hover:text-gray-300 transition-colors">Privacy</a>
            <a href="mailto:support@videodown.app" className="hover:text-gray-300 transition-colors">Support</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
