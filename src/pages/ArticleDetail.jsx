import { useParams, Link } from 'react-router-dom'
import { getArticleBySlug } from '../data/articles'
import SEOHead from '../components/SEOHead'

function renderBlock(block, idx) {
  switch (block.type) {
    case 'h2':
      return (
        <h2 key={idx} className="text-xl font-bold text-thai-blue mt-8 mb-3">
          {block.text}
        </h2>
      )
    case 'p':
      return (
        <p key={idx} className="text-gray-700 leading-relaxed mb-4">
          {block.text}
        </p>
      )
    case 'list':
      return (
        <ul key={idx} className="list-disc pl-6 mb-4 space-y-1.5">
          {block.items.map((item, i) => (
            <li key={i} className="text-gray-700 leading-relaxed">
              {item}
            </li>
          ))}
        </ul>
      )
    default:
      return null
  }
}

export default function ArticleDetail() {
  const { slug } = useParams()
  const article = getArticleBySlug(slug)

  if (!article) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-gray-500 text-lg mb-4">ไม่พบบทความที่คุณค้นหา</p>
        <Link to="/articles" className="text-thai-blue underline text-sm">
          ดูบทความทั้งหมด
        </Link>
      </div>
    )
  }

  return (
    <>
      <SEOHead pathname={`/articles/${slug}`} article={article} />
      <div className="max-w-3xl mx-auto px-4 py-8 page-in">
        <Link
          to="/articles"
          className="inline-flex items-center gap-1 text-sm text-thai-blue hover:underline mb-6"
        >
          ← บทความทั้งหมด
        </Link>
        <div className="card p-6 sm:p-8">
          <div className="flex items-center gap-2 mb-3">
            <span className="bg-thai-blue/10 text-thai-blue text-xs font-semibold px-2 py-0.5 rounded-full">
              {article.category}
            </span>
            <span className="text-gray-400 text-xs">{article.readMinutes} นาทีในการอ่าน</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-3 leading-snug">{article.title}</h1>
          <p className="text-gray-600 text-sm mb-8 border-b border-gray-100 pb-6">{article.summary}</p>
          <article className="prose-sm">
            {article.content.map((block, idx) => renderBlock(block, idx))}
          </article>
          <div className="mt-10 pt-6 border-t border-gray-100">
            <Link
              to="/articles"
              className="inline-flex items-center gap-1 text-sm text-thai-blue hover:underline"
            >
              ← กลับดูบทความทั้งหมด
            </Link>
          </div>
        </div>
      </div>
    </>
  )
}
