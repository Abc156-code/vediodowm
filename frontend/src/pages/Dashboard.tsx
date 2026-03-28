import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Crown, CreditCard, LogOut, RefreshCw, ExternalLink } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import api from '../utils/api'
import toast from 'react-hot-toast'

export default function Dashboard() {
  const { user, token, setAuth, logout } = useAuthStore()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [cancelLoading, setCancelLoading] = useState(false)
  const [portalLoading, setPortalLoading] = useState(false)

  // Refresh user info after returning from checkout
  useEffect(() => {
    if (searchParams.get('subscribed') === '1') {
      toast.success('Subscription activated! 🎉')
      refreshUser()
    }
  }, [])

  const refreshUser = async () => {
    try {
      const { data } = await api.get('/auth/me')
      setAuth(data, token!)
    } catch {
      toast.error('Failed to refresh user data')
    }
  }

  const handleCancel = async () => {
    if (!confirm('Cancel subscription? You\'ll keep access until the end of your billing period.')) return
    setCancelLoading(true)
    try {
      await api.post('/payment/subscribe/cancel')
      toast.success('Subscription will cancel at period end')
      refreshUser()
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to cancel')
    } finally {
      setCancelLoading(false)
    }
  }

  const handleBillingPortal = async () => {
    setPortalLoading(true)
    try {
      const { data } = await api.post('/payment/billing-portal')
      window.open(data.url, '_blank')
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to open billing portal')
    } finally {
      setPortalLoading(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/')
    toast.success('Logged out')
  }

  if (!user) return null

  const subEndDate = user.subscription_end_date
    ? new Date(user.subscription_end_date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : null

  return (
    <div className="max-w-3xl mx-auto px-4 py-16">
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="text-3xl font-bold">My Account</h1>
          <p className="text-gray-400 mt-1">{user.email}</p>
        </div>
        <button onClick={handleLogout} className="flex items-center gap-2 text-gray-400 hover:text-red-400 transition-colors text-sm">
          <LogOut size={16} />
          Logout
        </button>
      </div>

      {/* Subscription status */}
      <div className={`card border-2 mb-6 ${user.is_premium ? 'border-yellow-500/50' : 'border-gray-700'}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              user.is_premium ? 'bg-yellow-500/20 text-yellow-400' : 'bg-gray-800 text-gray-400'
            }`}>
              <Crown size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold flex items-center gap-2">
                {user.is_premium ? 'Pro Monthly' : 'Free Plan'}
                {user.is_premium && (
                  <span className="text-xs bg-yellow-500 text-black px-2 py-0.5 rounded-full font-bold">ACTIVE</span>
                )}
              </h2>
              <p className="text-gray-400 text-sm mt-0.5">
                {user.is_premium
                  ? subEndDate ? `Renews on ${subEndDate}` : 'Active subscription'
                  : 'Upgrade to unlock HD downloads'}
              </p>
            </div>
          </div>
          <button onClick={refreshUser} className="text-gray-500 hover:text-gray-300 transition-colors mt-1">
            <RefreshCw size={16} />
          </button>
        </div>

        {user.is_premium ? (
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              onClick={handleBillingPortal}
              disabled={portalLoading}
              className="btn-secondary flex items-center gap-2 text-sm py-2"
            >
              {portalLoading ? <span className="animate-spin w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full" /> : <CreditCard size={15} />}
              Manage Billing
              <ExternalLink size={13} />
            </button>
            <button
              onClick={handleCancel}
              disabled={cancelLoading}
              className="flex items-center gap-2 text-sm text-red-400 hover:text-red-300 transition-colors py-2 px-4"
            >
              {cancelLoading ? <span className="animate-spin w-4 h-4 border-2 border-red-400 border-t-transparent rounded-full" /> : null}
              Cancel Subscription
            </button>
          </div>
        ) : (
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/pricing" className="btn-primary flex items-center gap-2 text-sm py-2.5">
              <Crown size={15} />
              Upgrade to Pro — $9.99/mo
            </Link>
            <Link to="/pricing" className="btn-secondary text-sm py-2.5">
              Pay Per Download — $1.99
            </Link>
          </div>
        )}
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link to="/" className="card hover:border-brand-500/50 transition-colors flex items-center gap-4">
          <div className="w-10 h-10 bg-brand-500/20 text-brand-400 rounded-xl flex items-center justify-center text-xl">⬇</div>
          <div>
            <div className="font-semibold">Download Videos</div>
            <div className="text-gray-400 text-sm">Paste a URL and go</div>
          </div>
        </Link>
        <Link to="/pricing" className="card hover:border-yellow-500/50 transition-colors flex items-center gap-4">
          <div className="w-10 h-10 bg-yellow-500/20 text-yellow-400 rounded-xl flex items-center justify-center text-xl">💎</div>
          <div>
            <div className="font-semibold">View Plans</div>
            <div className="text-gray-400 text-sm">Compare free vs pro</div>
          </div>
        </Link>
      </div>
    </div>
  )
}
