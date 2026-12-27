const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { createHash } = require('node:crypto')
const path = require('node:path')

test('公開用のスクリプトとスタイルシートのURLが各ファイルの内容に一致する', () => {
  const read = file => readFileSync(path.join(__dirname, '..', file), 'utf8')
  const urls = [...read('index.html').matchAll(/<(?:script\b[^>]*src|link rel="stylesheet" href)="([^"]+)"/g)]
  assert.ok(urls.some(([, url]) => url.startsWith('app.js?')))
  assert.ok(urls.some(([, url]) => url.startsWith('style.css?')))
  for (const [, url] of urls) {
    const [file] = url.split('?')
    const hash = createHash('sha256').update(read(file).replace(/\r\n/g, '\n')).digest('hex')
    assert.equal(url, file + '?v=' + hash.slice(0, 12), file + ' の変更後は node build.js --web を実行してください')
  }
})
