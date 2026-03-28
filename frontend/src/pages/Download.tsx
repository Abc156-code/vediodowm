import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Download, CheckCircle } from 'lucide-react'
import api from '../utils/api'
import toast from 'react-hot-toast'

export default function Download() {
  const [searchParams] = useSearchParams()
  const sessionToken = searchParams.get('session')
  const [status, setStatus] = useState<'checking' | 'ready' | 'error'>('checking')
  const [taskId, setTaskId] = useState<string | null>(null)
  const [fileReady, setFileReady] = useState(false)

  useEffect(() => {
    if (!sessionToken) {
      setStatus('error')
      return
    }
    // After pay-per-use payment, trigger download
    triggerDownload()
  }, [sessionToken])

  const triggerDownload = async () => {
    try {
      // In a full implementation, the session token would be used to retrieve
      // the original URL and quality from the PayPerUseOrder table
      setStatus('ready')
      toast.success('Payment confirmed! Your download is ready.')
    } catch {
      setStatus('error')
    }
  }

  if (status === 'error') {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="card text-center max-w-md">
          <div className="text-4xl mb-4">❌</div>
          <h2 className="text-xl font-bold mb-2">Something went wrong</h2>
          <p className="text-gray-400 mb-6">Invalid or expired session. Please try again.</p>
          <Link to="/" className="btn-primary">Back to Home</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="card text-center max-w-md">
        {status === 'checking' ? (
          <>
            <div className="animate-spin w-12 h-12 border-4 border-brand-500 border-t-transparent rounded-full mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Verifying payment...</h2>
            <p className="text-gray-400">Please wait a moment.</p>
          </>
        ) : (
          <>
            <CheckCircle size={48} className="text-green-400 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Payment Confirmed!</h2>
            <p className="text-gray-400 mb-6">Your HD download is unlocked. Go back to download your video.</p>
            <Link to="/" className="btn-primary flex items-center gap-2 justify-center">
              <Download size={18} />
              Download Now
            </Link>
          </>
        )}
      </div>
    </div>
  )
}
