import assert from 'node:assert/strict'

const rows = Array.from({ length: 30 }, (_, index) => {
  const rank = index + 1
  const title = index % 2 ? 'Building a small Node.js app' : 'This is - self-explained example'
  return `<tr class="athing" id="${1000 + rank}">
    <td class="rank">${rank}.</td><td><span class="titleline"><a>${title} ${rank}.</a></span></td>
    </tr><tr><td class="subtext"><span class="score">${rank % 7} points</span>
    <a>${rank % 11} comments</a></td></tr>`
})

globalThis.fetch = async (input) => {
  assert.equal(input, 'https://news.ycombinator.com/')
  return new Response('<table>' + rows.join('') + '</table>')
}
