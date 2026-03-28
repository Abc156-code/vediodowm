import { Link } from 'react-router-dom'
import { Check, Zap, Crown, Sparkles } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import api from '../utils/api'
import toast from 'react-hot-toast'
import { useState } from 'react'

const PLANS = [
  {
    id: 'free',
    name: 'Free',
    price: '$0',
    period: 'forever',
    icon: <Zap size={22} />,
    color: 'border-gray-700',
    accent: 'text-gray-300',
    badge: null,
    features: [
      'Parse video info (any platform)',
      'Download up to 720p',
      'MP3 audio extraction',
      '1000+ supported platforms',
      'No registration required',
    ],
    cta: 'Start Free',
    ctaLink: '/',
  },
  {
    id: 'per_use',
    name: 'Pay Per Download',
    price: '$1.99',
    period: 'per HD download',
    icon: <Sparkles size={22} />,
    color: 'border-brand-500',
    accent: 'text-brand-400',
    badge: 'Most Flexible',
    features: [
      'All Free features',
      'Download up to 4K / 1080p',
      'No subscription needed',
      'No account required',
      'Pay with Stripe or PayPal',
    ],
    cta: 'Pay & Download',
    ctaLink: '/?payperuse=1',
    provider: 'both',
  },
  {
    id: 'monthly',
    name: 'Pro Monthly',
    price: '$9.99',
    period: 'per month',
    icon: <Crown size={22} />,
    color: 'border-yellow-500',
    accent: 'text-yellow-400',
    badge: 'Best Value',
    features: [
      'All Free features',
      'Unlimited HD downloads (1080p/4K)',
      'Auto-renewal, cancel anytime',
      'Priority processing',
      'Stripe & PayPal accepted',
    ],
    cta: 'Subscribe Now',
    provider: 'both',
  },
]

export default function Pricing() {
  const { user, token } = useAuthStore()
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null)

  const handleSubscribe = async (provider: string) => {
    if (!token) {
      toast.error('Please sign in to subscribe')
      return
    }
    setCheckoutLoading(provider)
    try {
      const { data } = await api.post('/payment/subscribe/checkout', { provider })
      window.location.href = data.checkout_url
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to start checkout')
    } finally {
      setCheckoutLoading(null)
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-20">
      <div className="text-center mb-14">
        <h1 className="text-4xl font-extrabold mb-4">Simple, Transparent Pricing</h1>
        <p className="text-gray-400 text-lg">
          Free for 720p and audio. Pay only when you need HD quality.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {PLANS.map((plan) => (
          <div
            key={plan.id}
            className={`card border-2 ${plan.color} relative flex flex-col`}
          >
            {plan.badge && (
              <div className={`absolute -top-3 left-1/2 -translate-x-1/2 ${
                plan.id === 'monthly' ? 'bg-yellow-500 text-black' : 'bg-brand-500 text-white'
              } text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap`}>
                {plan.badge}
              </div>
            )}

            <div className={`${plan.accent} mb-4`}>{plan.icon}</div>
            <h3 className="text-xl font-bold mb-1">{plan.name}</h3>
            <div className="mb-2">
              <span className="text-4xl font-extrabold">{plan.price}</span>
              <span className="text-gray-500 text-sm ml-1">/{plan.period}</span>
            </div>

            <ul className="flex-1 space-y-3 my-6">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm text-gray-300">
                  <Check size={16} className="text-green-400 mt-0.5 flex-shrink-0" />
                  {f}
                </li>
              ))}
            </ul>

            {/* CTA */}
            {plan.id === 'free' && (
              <Link to={plan.ctaLink!} className="btn-secondary text-center block">
                {plan.cta}
              </Link>
            )}

            {plan.id === 'per_use' && (
              <Link to="/?payperuse=1" className="btn-primary text-center block">
                {plan.cta}
              </Link>
            )}

            {plan.id === 'monthly' && (
              <div className="flex flex-col gap-2">
                {user?.is_premium ? (
                  <div className="text-center text-green-400 font-semibold py-3 bg-green-500/10 rounded-xl">
                    ✓ You're already subscribed
                  </div>
                ) : (
                  <>
                    <button
                      onClick={() => handleSubscribe('stripe')}
                      disabled={checkoutLoading !== null}
                      className="btn-primary flex items-center justify-center gap-2"
                    >
                      {checkoutLoading === 'stripe' ? (
                        <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                      ) : null}
                      Pay with Card (Stripe)
                    </button>
                    <button
                      onClick={() => handleSubscribe('paypal')}
                      disabled={checkoutLoading !== null}
                      className="bg-[#FFC439] hover:bg-[#f0b429] text-black font-bold px-6 py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2"
                    >
                      {checkoutLoading === 'paypal' ? (
                        <span className="animate-spin w-4 h-4 border-2 border-black border-t-transparent rounded-full" />
                      ) : null}
                      Pay with PayPal
                    </button>
                    {!token && (
                      <p className="text-xs text-gray-500 text-center mt-1">
                        <Link to="/register" className="text-brand-400 hover:underline">Create account</Link> to subscribe
                      </p>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* FAQ */}
      <div className="mt-20">
        <h2 className="text-2xl font-bold text-center mb-10">Frequently Asked Questions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            { q: 'Do I need to create an account?', a: 'No! You can download videos up to 720p and audio for free without any account. For HD downloads, you can pay per use without registering.' },
            { q: 'What payment methods are accepted?', a: 'We accept all major credit/debit cards via Stripe, and PayPal. Subscriptions auto-renew monthly.' },
            { q: 'Can I cancel my subscription?', a: 'Yes, cancel anytime from your dashboard. You\'ll keep access until the end of the billing period.' },
            { q: 'Which platforms are supported?', a: 'YouTube, X/Twitter, TikTok, Bilibili, Instagram, Facebook, Vimeo, Twitch and 1000+ more powered by yt-dlp.' },
          ].map(({ q, a }) => (
            <div key={q} className="card">
              <h4 className="font-semibold mb-2">{q}</h4>
              <p className="text-gray-400 text-sm">{a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
