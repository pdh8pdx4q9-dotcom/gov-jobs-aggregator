import { Link } from 'react-router-dom'
import { JOBS } from '../data/jobs'
import { useFavorites } from '../hooks/useFavorites'
import JobCard from '../components/JobCard'

export default function Favorites() {
  const { favorites, isFav, toggle } = useFavorites()
  const savedJobs = JOBS.filter(j => favorites.has(j.id))

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 page-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">★ Wishlist</h1>
          <p className="text-gray-400 text-sm mt-1">{savedJobs.length} ตำแหน่งที่บันทึกไว้</p>
        </div>
        <Link to="/" className="btn-secondary">← ค้นหาเพิ่ม</Link>
      </div>

      {savedJobs.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <div className="text-6xl mb-4">☆</div>
          <p className="text-xl font-medium mb-2">ยังไม่มีตำแหน่งใน Wishlist</p>
          <p className="text-sm mb-6">กด ☆ ที่การ์ดงานเพื่อบันทึก</p>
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
