import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { articles, getArticleBySlug } from '../data/articles'
import Articles from '../pages/Articles'
import ArticleDetail from '../pages/ArticleDetail'

function renderWithRouter(ui, { initialEntries = ['/'] } = {}) {
  return render(<MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>)
}

describe('articles data', () => {
  it('has at least 3 articles', () => {
    expect(articles.length).toBeGreaterThanOrEqual(3)
  })

  it('each article has required fields', () => {
    for (const a of articles) {
      expect(a.slug).toBeTruthy()
      expect(a.title).toBeTruthy()
      expect(a.summary).toBeTruthy()
      expect(a.category).toBeTruthy()
      expect(Array.isArray(a.content)).toBe(true)
      expect(a.content.length).toBeGreaterThan(0)
    }
  })

  it('getArticleBySlug returns correct article', () => {
    const first = articles[0]
    expect(getArticleBySlug(first.slug)).toBe(first)
  })

  it('getArticleBySlug returns null for unknown slug', () => {
    expect(getArticleBySlug('does-not-exist')).toBeNull()
  })
})

describe('Articles list page', () => {
  it('renders page heading', () => {
    renderWithRouter(<Articles />)
    expect(screen.getByText('บทความเตรียมสมัครงานราชการ')).toBeInTheDocument()
  })

  it('renders all article titles', () => {
    renderWithRouter(<Articles />)
    for (const a of articles) {
      expect(screen.getByText(a.title)).toBeInTheDocument()
    }
  })

  it('renders article categories', () => {
    renderWithRouter(<Articles />)
    const categories = [...new Set(articles.map((a) => a.category))]
    for (const cat of categories) {
      expect(screen.getAllByText(cat).length).toBeGreaterThan(0)
    }
  })
})

describe('ArticleDetail page', () => {
  function renderDetail(slug) {
    return renderWithRouter(
      <Routes>
        <Route path="/articles/:slug" element={<ArticleDetail />} />
      </Routes>,
      { initialEntries: [`/articles/${slug}`] },
    )
  }

  it('renders article title for valid slug', () => {
    const article = articles[0]
    renderDetail(article.slug)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(article.title)
  })

  it('renders article summary', () => {
    const article = articles[0]
    renderDetail(article.slug)
    expect(screen.getByText(article.summary)).toBeInTheDocument()
  })

  it('renders h2 headings from content', () => {
    const article = articles[0]
    renderDetail(article.slug)
    const h2blocks = article.content.filter((b) => b.type === 'h2')
    for (const block of h2blocks) {
      expect(screen.getByRole('heading', { name: block.text })).toBeInTheDocument()
    }
  })

  it('renders not-found state for unknown slug', () => {
    renderDetail('unknown-slug-xyz')
    expect(screen.getByText('ไม่พบบทความที่คุณค้นหา')).toBeInTheDocument()
  })

  it('renders back link', () => {
    renderDetail(articles[0].slug)
    expect(screen.getAllByText(/บทความทั้งหมด/).length).toBeGreaterThan(0)
  })
})
