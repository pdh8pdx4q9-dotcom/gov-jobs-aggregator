import { Link } from 'react-router-dom'
import { articles } from '../data/articles'
import SEOHead from '../components/SEOHead'

export default function Articles() {
  return (
    <>
      <SEOHead pathname="/articles" />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-thai-blue mb-2">บทความเตรียมสมัครงานราชการ</h1>
        <p className="text-white/60 text-sm mb-8">
          แนวทางและเทคนิคสำหรับผู้สมัครงานราชการ ตั้งแต่เตรียมเอกสารจนถึงผ่านสัมภาษณ์
        </p>
        <div className="flex flex-col gap-5">
          {articles.map((article) => (
            <Link
              key={article.slug}
              to={`/articles/${article.slug}`}
              className="glass-panel rounded-xl shadow-premium border border-white/10 p-5 hover:shadow-md hover:border-thai-blue/30 transition-all group"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="bg-thai-blue/10 text-thai-blue text-xs font-semibold px-2 py-0.5 rounded-full">
                  {article.category}
                </span>
                <span className="text-white/40 text-xs">{article.readMinutes} นาที</span>
              </div>
              <h2 className="text-lg font-bold text-white/90 group-hover:text-thai-blue transition-colors mb-1 leading-snug">
                {article.title}
              </h2>
              <p className="text-white/60 text-sm line-clamp-2">{article.summary}</p>
            </Link>
          ))}
        </div>
      </div>
    </>
  )
}
