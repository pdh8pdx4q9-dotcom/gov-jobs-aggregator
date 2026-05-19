import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

let mockJobsState = {
  jobs: [],
  loading: false,
  error: null,
  fromApi: false,
}

vi.mock('../hooks/useFavorites', () => ({
  useFavorites: () => ({
    favorites: new Set([999]),
    isFav: (id) => id === 999,
    toggle: vi.fn(),
  }),
}))

vi.mock('../components/JobCard', () => ({
  default: ({ job }) => <div>{job.title}</div>,
}))

vi.mock('../hooks/useJobs', () => ({
  useJobs: () => mockJobsState,
}))

beforeEach(() => {
  mockJobsState = {
    jobs: [],
    loading: false,
    error: null,
    fromApi: false,
  }
})

describe('Favorites', () => {
  it('renders jobs saved from API-backed data', async () => {
    mockJobsState = {
      jobs: [
        {
          id: 999,
          title: 'นักวิชาการคอมพิวเตอร์',
        },
      ],
      loading: false,
      error: null,
      fromApi: true,
    }

    const { default: FavoritesPage } = await import('../pages/Favorites')

    render(
      <MemoryRouter>
        <FavoritesPage />
      </MemoryRouter>
    )

    expect(screen.getByText('นักวิชาการคอมพิวเตอร์')).toBeInTheDocument()
    expect(screen.getByText('🗄️ DB')).toBeInTheDocument()
    expect(screen.getByText('1 ตำแหน่งที่บันทึกไว้')).toBeInTheDocument()
  })

  it('shows empty state when saved ids are absent from offline data', async () => {
    mockJobsState = {
      jobs: [],
      loading: false,
      error: 'ไม่สามารถเชื่อมต่อ API — ใช้ข้อมูล Offline',
      fromApi: false,
    }

    const { default: FavoritesPage } = await import('../pages/Favorites')

    render(
      <MemoryRouter>
        <FavoritesPage />
      </MemoryRouter>
    )

    expect(screen.getByText('ยังไม่มีตำแหน่งใน Wishlist')).toBeInTheDocument()
    expect(screen.getByText('⚠️ Offline')).toBeInTheDocument()
  })
})
