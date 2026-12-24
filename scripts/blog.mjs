// Writes blog/ (the index and one page per posts/*.md) and public/sitemap.xml, before dev and build.
// A post's front matter: title, description, slug, date (YYYY-MM-DD), author, authorUrl, image, and updated
// (YYYY-MM-DD, optional, only for a real change to the text).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { marked } from 'marked'

const site = 'https://drawa.cc'
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const day = d => new Date(d).toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })

const posts = readdirSync('posts').filter(f => f.endsWith('.md')).map(f => {
  const [, head, body] = readFileSync(`posts/${f}`, 'utf8').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? []
  if (!head) throw new Error(`posts/${f}: no front matter`)
  const post = Object.fromEntries(head.split('\n').map(l => {
    const i = l.indexOf(':')
    return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"(.*)"$/, '$1')]
  }))
  for (const k of ['title', 'description', 'slug', 'date', 'author', 'authorUrl', 'image']) if (!post[k]) throw new Error(`posts/${f}: no ${k}`)
  return { ...post, body }
}).sort((a, b) => b.date.localeCompare(a.date))

// the bar, footer and head come from the features page, so the blog follows the site's chrome
const page = readFileSync('features/index.html', 'utf8')
const cut = (from, to) => page.slice(page.indexOf(from), page.indexOf(to) + to.length)
const nav = `<nav aria-label="Pages">
      <a href="/features/">Features</a>
      <a href="/#faq">FAQ</a>
      <a href="/blog/" aria-current="page">Blog</a>
      <a href="https://github.com/HimalayanNomads/drawa#readme">Docs</a>
      <a href="/#install">Install</a>
    </nav>`
const header = cut('<header id="top"', '</header>').replace(/<nav[\s\S]*?<\/nav>/, nav)
const footer = cut('<footer class="foot">', '</footer>')
const theme = page.match(/<script>\/\* theme before[\s\S]*?<\/script>/)[0]
const analytics = page.match(/<script async src="https:\/\/www\.googletagmanager[\s\S]*?<\/script>\s*<script>[\s\S]*?<\/script>/)?.[0] ?? ''

const html = ({ title, description, path, type, main, data }) => `<!doctype html>
<html lang="en">
<meta charset="utf-8">
${analytics}
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="Drawa">
<meta property="og:url" content="${site}${path}">
<meta property="og:image" content="${site}/og.png?v=4">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="canonical" href="${site}${path}">
${data ? `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>\n` : ''}${theme}
<link rel="stylesheet" href="/src/styles/index.css">
<link rel="stylesheet" href="/src/styles/blog.css">

<a class="skip" href="#main">Skip to content</a>

${header}

<main id="main" class="blog">
${main}
</main>

${footer}

<script type="module" src="/src/chrome.ts"></script>
</html>
`
const write = (dir, text) => { mkdirSync(dir, { recursive: true }); writeFileSync(`${dir}/index.html`, text) }

for (const p of posts) {
  const path = `/blog/${p.slug}/`
  const body = marked.parse(p.body).replace(/<table>[\s\S]*?<\/table>/g, t => `<div class="scroll">${t}</div>`)
  write(`blog/${p.slug}`, html({
    title: p.title, description: p.description, path, type: 'article',
    data: {
      '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.description, datePublished: p.date, dateModified: p.updated ?? p.date,
      author: { '@type': 'Person', name: p.author, url: p.authorUrl }, publisher: { '@type': 'Organization', name: 'Drawa', url: `${site}/` },
      mainEntityOfPage: `${site}${path}`, image: `${site}${p.image}`,
    },
    main: `<article class="wrap post">
<p class="crumb"><a href="/">Drawa</a> <span aria-hidden="true">/</span> <a href="/blog/">Blog</a></p>
<h1>${esc(p.title)}</h1>
<p class="by"><a href="${esc(p.authorUrl)}" rel="author">${esc(p.author)}</a> · <time datetime="${p.date}">${day(p.date)}</time>${p.updated ? ` · Updated <time datetime="${p.updated}">${day(p.updated)}</time>` : ''}</p>
${body}</article>`,
  }))
}
write('blog', html({
  title: 'Drawa blog', description: 'Practical notes on working with coding agents, from the people building Drawa.', path: '/blog/', type: 'website',
  main: `<div class="wrap post">
<p class="crumb"><a href="/">Drawa</a> <span aria-hidden="true">/</span> Blog</p>
<h1>Blog</h1>
<ul class="posts">
${posts.map(p => `<li><a href="/blog/${p.slug}/">${esc(p.title)}</a><p>${esc(p.description)}</p><time datetime="${p.date}">${day(p.date)}</time></li>`).join('\n')}
</ul>
</div>`,
}))

const urls = [['/'], ['/features/'], ['/play/'], ['/blog/'], ...posts.map(p => [`/blog/${p.slug}/`, p.updated ?? p.date])]
writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, mod]) => `  <url><loc>${site}${u}</loc>${mod ? `<lastmod>${mod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`)
