import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useArticles } from '../hooks/useArticles'
import SEOHead from '../components/SEOHead'
import PublicAd from '../components/PublicAd'

export default function Articles() {
  const [searchParams] = useSearchParams()
  const [query, setQuery] = useState(() => searchParams.get('q') || '')
  const { articles } = useArticles(query)

  return (
    <>
      <SEOHead pathname="/articles" />
      <div className="max-w-4xl mx-auto px-4 py-6 sm:py-8 page-in">
        <div className="mb-6">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-thai-blue text-[11px] font-semibold border border-blue-100 mb-2">
            🤖 อัปเดตบทความวิเคราะห์สนามสอบราชการใหม่ทุกเดือนโดย AI Career Analyst
          </span>
          <h1 className="text-2xl font-bold text-thai-blue mb-1.5">บทความเตรียมสมัครงานราชการ</h1>
          <p className="text-gray-600 text-xs sm:text-sm">
            แนวทาง เทคนิคเตรียมสอบ และบทวิเคราะห์แนวโน้มตำแหน่งงานราชการรายเดือน ตั้งแต่ตรวจคุณวุฒิจนถึงผ่านสัมภาษณ์
          </p>
        </div>

        <PublicAd placement="home_top" />

        <div className="mb-5">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="🔍 ค้นหาบทความ เช่น ภาค ก., สัมภาษณ์, พนักงานราชการ, วุฒิการศึกษา..."
            className="input-field text-sm"
          />
        </div>

        {articles.length === 0 ? (
          <div className="card text-center py-12 text-gray-500 text-sm">
            ไม่พบบทความที่ตรงกับคำค้นหา &ldquo;{query}&rdquo;
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {articles.map((article) => (
              <Link
                key={article.slug}
                to={`/articles/${article.slug}`}
                className="card border border-gray-200 hover:shadow-md hover:border-thai-blue/40 transition-all group"
              >
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="bg-thai-blue/10 text-thai-blue text-xs font-semibold px-2 py-0.5 rounded-full">
                    {article.category}
                  </span>
                  {article.isAiGenerated && (
                    <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold px-2 py-0.5 rounded-full">
                      ✨ อัปเดตประจำเดือน
                    </span>
                  )}
                  <span className="text-gray-400 text-xs">{article.readMinutes} นาที</span>
                  {article.publishedAt && (
                    <span className="text-gray-400 text-xs">
                      · {new Date(article.publishedAt).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  )}
                </div>
                <h2 className="text-base sm:text-lg font-bold text-gray-900 group-hover:text-thai-blue transition-colors mb-1 leading-snug">
                  {article.title}
                </h2>
                <p className="text-gray-600 text-xs sm:text-sm line-clamp-2">{article.summary}</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
