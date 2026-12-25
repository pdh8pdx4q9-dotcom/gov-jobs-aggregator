import { Link } from 'react-router-dom'
import { useFavorites } from '../hooks/useFavorites'
import { useJobs } from '../hooks/useJobs'
import JobCard from '../components/JobCard'

export default function Favorites() {
  const { favorites, isFav, toggle } = useFavorites()
  const { jobs, loading, error, fromApi } = useJobs()
  const savedJobs = jobs.filter(job => favorites.has(job.id))

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 page-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">★ Wishlist</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-gray-500">
            <p>{savedJobs.length} ตำแหน่งที่บันทึกไว้</p>
            {fromApi && !loading && (
              <span className="bg-green-100 text-green-700 px-1.5 py-0.5 rounded text-[10px] font-medium">
                🗄️ DB
              </span>
            )}
            {error && !loading && (
              <span className="text-[10px] text-amber-600" title={error}>
                ⚠️ Offline
              </span>
            )}
          </div>
        </div>
        <Link to="/" className="btn-secondary">← ค้นหาเพิ่ม</Link>
      </div>

      {loading ? (
        <div className="text-center py-20 text-gray-500">
          <div className="text-5xl mb-4 animate-pulse">★</div>
          <p>กำลังโหลดรายการที่บันทึกไว้...</p>
        </div>
      ) : savedJobs.length === 0 ? (
        <div className="card text-center py-20 text-gray-500">
          <div className="text-6xl mb-4 text-thai-gold">☆</div>
          <p className="text-xl font-semibold text-gray-800 mb-2">ยังไม่มีตำแหน่งใน Wishlist</p>
          <p className="text-sm text-gray-500 mb-6">กด ☆ ที่การ์ดงานเพื่อบันทึกตำแหน่งที่คุณสนใจ</p>
          <Link to="/" className="btn-primary">ดูงานราชการ →</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedJobs.map(job => (
            <JobCard
              key={job.id}
              job={job}
              isFav={isFav(job.id)}
              onToggleFav={toggle}
            />
          ))}
        </div>
      )}
    </div>
  )
}
