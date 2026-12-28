// 問題エディターの開発サーバー。手元で使うためのもので、公開用のビルドには含めない。
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { join } from 'node:path'
import vue from '@vitejs/plugin-vue'
import { defineConfig, type Plugin } from 'vite'

const projectRoot = join(import.meta.dirname, '..', '..')
const quizDir = join(projectRoot, 'public', 'quizzes')

type Title = { ja: string; en?: string }
type Index = { courses: { sections: { id: string; title: Title }[] }[] }

const filePath = (name: string) => join(quizDir, `${name}.json`)
const read = (name: string) => readFileSync(filePath(name), 'utf-8')
const write = (name: string, data: unknown) =>
  writeFileSync(filePath(name), JSON.stringify(data, null, 2) + '\n')
/** 読み込んだ後に別の手段で書き換えられていないかを確かめるための値 */
const versionOf = (content: string) => createHash('sha256').update(content).digest('hex')

function send(res: ServerResponse, status: number, data: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(data))
}

async function readBody(req: IncomingMessage) {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk as Buffer)
  return JSON.parse(Buffer.concat(chunks).toString('utf-8'))
}

function loadAll() {
  const index = JSON.parse(read('index')) as Index
  const sections = index.courses.flatMap((c) => c.sections).map(({ id }) => {
    const content = read(id)
    return { version: versionOf(content), section: JSON.parse(content) }
  })
  return { index, sections }
}

async function save(id: string, req: IncomingMessage, res: ServerResponse) {
  const { section, version } = await readBody(req)
  const index = JSON.parse(read('index')) as Index
  // 一覧にある ID だけを受け付け、関係のないファイルには書き込まない
  const summary = index.courses.flatMap((c) => c.sections).find((s) => s.id === id)
  if (!summary || section?.id !== id || !Array.isArray(section.questions)) {
    send(res, 400, { error: '保存できないデータです' })
    return
  }
  if (versionOf(read(id)) !== version) {
    send(res, 409, { error: 'ファイルがほかの手段で変更されています' })
    return
  }
  write(id, section)
  // セクション名は index.json にもあるので揃える
  if (JSON.stringify(summary.title) !== JSON.stringify(section.title)) {
    summary.title = section.title
    write('index', index)
  }
  send(res, 200, { version: versionOf(read(id)) })
}

function quizApi(): Plugin {
  return {
    name: 'quiz-api',
    configureServer(server) {
      server.middlewares.use('/api/quizzes', (req, res) => {
        const id = (req.url ?? '').replace(/^\//, '')
        const run = async () => {
          if (req.method === 'GET' && !id) send(res, 200, loadAll())
          else if (req.method === 'PUT' && id) await save(id, req, res)
          else send(res, 404, { error: 'not found' })
        }
        run().catch((e) => send(res, 500, { error: String(e) }))
      })
    },
  }
}

export default defineConfig({
  root: import.meta.dirname,
  publicDir: false,
  cacheDir: join(projectRoot, 'node_modules', '.vite-quiz-editor'),
  plugins: [vue(), quizApi()],
  server: {
    port: 5180,
    open: true,
    fs: { allow: [projectRoot] },
  },
})
