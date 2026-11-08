import type { Section, SectionIndex } from './types'

function quizURL(name: string): string {
  return `${import.meta.env.BASE_URL}quizzes/${name}.json`
}

async function fetchJSON<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`failed to fetch ${url}: ${res.status}`)
  }
  return (await res.json()) as T
}

export function loadSectionIndex(): Promise<SectionIndex> {
  return fetchJSON<SectionIndex>(quizURL('index'))
}

export function loadSection(id: string): Promise<Section> {
  return fetchJSON<Section>(quizURL(encodeURIComponent(id)))
}
