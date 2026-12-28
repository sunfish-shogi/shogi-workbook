import { findMates } from './mate'

// 探索には数秒かかることがあるため、画面が固まらないように別スレッドで行う
self.onmessage = (e: MessageEvent<{ key: number; sfen: string }>) => {
  const { key, sfen } = e.data
  try {
    self.postMessage({ key, result: findMates(sfen) })
  } catch (error) {
    self.postMessage({ key, error: String(error) })
  }
}
