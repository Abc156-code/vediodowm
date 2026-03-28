import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Download, Zap, Shield, Globe, ChevronRight, Play, Music, Film } from 'lucide-react'
import api from '../utils/api'
import toast from 'react-hot-toast'

const PLATFORMS = [
  { name: 'YouTube', color: 'bg-red-500', icon: '▶' },
  { name: 'X/Twitter', color: 'bg-black border border-gray-700', icon: '𝕏' },
  { name: 'TikTok', color: 'bg-gray-900 border border-pink-500', icon: '♪' },
  { name: 'Bilibili', color: 'bg-blue-500', icon: 'B' },
  { name: 'Instagram', color: 'bg-gradient-to-br from-purple-500 to-pink-500', icon: '◈' },
  { name: 'Facebook', color: 'bg-blue-600', icon: 'f' },
  { name: 'Vimeo', color: 'bg-teal-500', icon: 'V' },
  { name: 'Twitch', color: 'bg-purple-600', icon: '♛' },
]

const FEATURES = [
  { icon: <Zap size={20} />, title: 'Lightning Fast', desc: 'Parse any video in seconds. No waiting, no queues.' },
  { icon: <Globe size={20} />, title: '1000+ Platforms', desc: 'Works with YouTube, X, TikTok, Bilibili, and thousands more.' },
  { icon: <Shield size={20} />, title: 'No Account Needed', desc: 'Download up to 720p free. No signup required.' },
  { icon: <Music size={20} />, title: 'Audio Extraction', desc: 'Extract MP3 audio from any video, completely free.' },
]

interface VideoInfo {
  title: string
  thumbnail: string
  duration: number
  uploader: string
  platform: string
  formats: Array<{ height: number; quality: string; is_free: boolean; ext: string }>
  audio_formats: Array<{ format_id: string; ext: string }>
}

export default function Home() {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [videoInfo, setVideoInfo] = useState<VideoInfo | null>(null)
  const [downloading, setDownloading] = useState(false)
  const navigate = useNavigate()

  const handleParse = async () => {
    if (!url.trim()) return toast.error('Please enter a video URL')
    setLoading(true)
    try {
      const { data } = await api.post('/video/parse', { url })
      setVideoInfo(data.data)
      toast.success('Video info loaded!')
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to parse video URL')
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = async (quality: number, format: string, isPaid: boolean) => {
    if (isPaid && format !== 'audio') {
      // Redirect to pay-per-use or pricing
      navigate(`/pricing?url=${encodeURIComponent(url)}&quality=${quality}`)
      return
    }
    setDownloading(true)
    try {
      const { data } = await api.post('/video/download', { url, quality, format })
      toast.success('Download started! Preparing your file...')
      // Poll for completion
      const taskId = data.task_id
      const poll = setInterval(async () => {
        const statusRes = await api.get(`/video/status/${taskId}`)
        if (statusRes.data.status === 'done') {
          clearInterval(poll)
          setDownloading(false)
          window.open(`/api/video/file/${taskId}`, '_blank')
          toast.success('File ready! Download starting...')
        }
      }, 2000)
    } catch (err: any) {
      const detail = err.response?.data?.detail
      if (err.response?.status === 402) {
        toast.error('HD quality requires a paid plan')
        navigate('/pricing')
      } else {
        toast.error(detail || 'Download failed')
      }
      setDownloading(false)
    }
  }

  const formatDuration = (secs: number) => {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden py-20 px-4">
        <div className="absolute inset-0 bg-gradient-to-b from-brand-900/20 to-transparent pointer-events-none" />
        <div className="max-w-3xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 bg-brand-500/10 border border-brand-500/30 rounded-full px-4 py-1.5 text-brand-400 text-sm mb-6">
            <Zap size={14} />
            Free up to 720p · Audio always free
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold mb-6 leading-tight">
            Download Any Video<br />
            <span className="text-brand-500">From Anywhere</span>
          </h1>
          <p className="text-gray-400 text-lg mb-10 max-w-xl mx-auto">
            Paste a link. Pick your quality. Done. Works with YouTube, X, TikTok, Bilibili, and 1000+ platforms.
          </p>

          {/* URL Input */}
          <div className="flex flex-col sm:flex-row gap-3 max-w-2xl mx-auto">
            <input
              className="input flex-1 text-lg"
              placeholder="Paste video URL here..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleParse()}
            />
            <button
              className="btn-primary flex items-center gap-2 justify-center whitespace-nowrap"
              onClick={handleParse}
              disabled={loading}
            >
              {loading ? (
                <span className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
              ) : (
                <Download size={18} />
              )}
              {loading ? 'Analyzing...' : 'Analyze'}
            </button>
          </div>
        </div>
      </section>

      {/* Video Result */}
      {videoInfo && (
        <section className="max-w-3xl mx-auto px-4 pb-12">
          <div className="card">
            <div className="flex gap-4 mb-6">
              {videoInfo.thumbnail && (
                <img src={videoInfo.thumbnail} alt="thumbnail" className="w-32 h-20 object-cover rounded-lg flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-lg truncate">{videoInfo.title}</h3>
                <p className="text-gray-400 text-sm mt-1">
                  {videoInfo.platform} · {videoInfo.uploader}
                  {videoInfo.duration ? ` · ${formatDuration(videoInfo.duration)}` : ''}
                </p>
              </div>
            </div>

            {/* Format grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
              {videoInfo.formats.map((fmt) => (
                <button
                  key={fmt.quality}
                  onClick={() => handleDownload(fmt.height, 'mp4', !fmt.is_free)}
                  disabled={downloading}
                  className={`flex items-center justify-between p-3 rounded-xl border transition-all duration-200 ${
                    fmt.is_free
                      ? 'border-gray-700 hover:border-brand-500 hover:bg-brand-500/10'
                      : 'border-yellow-600/50 hover:border-yellow-500 hover:bg-yellow-500/10'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Film size={16} className={fmt.is_free ? 'text-brand-400' : 'text-yellow-400'} />
                    <span className="font-semibold">{fmt.quality}</span>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    fmt.is_free ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'
                  }`}>
                    {fmt.is_free ? 'Free' : 'HD'}
                  </span>
                </button>
              ))}

              {/* Audio option */}
              <button
                onClick={() => handleDownload(0, 'audio', false)}
                disabled={downloading}
                className="flex items-center justify-between p-3 rounded-xl border border-purple-700/50 hover:border-purple-500 hover:bg-purple-500/10 transition-all duration-200"
              >
                <div className="flex items-center gap-2">
                  <Music size={16} className="text-purple-400" />
                  <span className="font-semibold">MP3</span>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-green-500/20 text-green-400">Free</span>
              </button>
            </div>

            {downloading && (
              <div className="flex items-center gap-3 text-brand-400 text-sm mt-2">
                <span className="animate-spin w-4 h-4 border-2 border-brand-400 border-t-transparent rounded-full" />
                Processing download, please wait...
              </div>
            )}

            <p className="text-xs text-gray-500 mt-3">
              🔒 HD formats (1080p+) require a paid plan. <Link to="/pricing" className="text-brand-400 hover:underline">View pricing →</Link>
            </p>
          </div>
        </section>
      )}

      {/* Platform logos */}
      <section className="max-w-5xl mx-auto px-4 py-12">
        <p className="text-center text-gray-500 text-sm mb-8 uppercase tracking-widest">Supported Platforms</p>
        <div className="flex flex-wrap justify-center gap-3">
          {PLATFORMS.map((p) => (
            <div key={p.name} className={`${p.color} text-white font-bold px-4 py-2 rounded-lg text-sm flex items-center gap-2`}>
              <span>{p.icon}</span>
              {p.name}
            </div>
          ))}
          <div className="bg-gray-800 text-gray-400 font-bold px-4 py-2 rounded-lg text-sm">
            +1000 more
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-5xl mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold text-center mb-12">Why VideoDown?</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map((f) => (
            <div key={f.title} className="card hover:border-brand-500/50 transition-colors">
              <div className="w-10 h-10 bg-brand-500/20 text-brand-400 rounded-xl flex items-center justify-center mb-4">
                {f.icon}
              </div>
              <h3 className="font-bold mb-2">{f.title}</h3>
              <p className="text-gray-400 text-sm">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="bg-gradient-to-r from-brand-900/40 to-brand-700/20 border-y border-brand-800/50 py-16 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">Need HD Quality?</h2>
          <p className="text-gray-400 mb-8">Unlock 1080p, 4K, and more with our Pro plans. Starting at just $1.99 per download.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/pricing" className="btn-primary flex items-center gap-2 justify-center">
              View Plans <ChevronRight size={16} />
            </Link>
            <Link to="/register" className="btn-secondary flex items-center gap-2 justify-center">
              Sign Up Free
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
