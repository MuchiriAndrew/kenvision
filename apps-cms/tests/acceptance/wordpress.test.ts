import test from 'node:test'
import assert from 'node:assert/strict'
import {cleanLegacyHtml} from '../../src/lib/wordpress/html'
import {normalizeWordPress} from '../../src/lib/wordpress/normalize'
import {lexicalToHtml,toLexical} from '../../src/lib/wordpress/lexical'
test('imported articles preserve tables, document links and useful media',()=>{
 const clean=cleanLegacyHtml('<table><thead><tr><th>Course</th></tr></thead><tbody><tr><td>CCTV</td></tr></tbody></table><a href="/download/course/">Download</a><img src="/wp-content/uploads/photo.jpg" alt="Training"><video controls src="/wp-content/uploads/lesson.mp4"></video>')
 assert.match(clean,/<th>Course<\/th>/);assert.match(clean,/href="\/download\/course\/"/);assert.match(clean,/loading="lazy"/);assert.match(clean,/<video controls/)
})
test('scripts, unsafe URLs, event handlers and foreign frames cannot execute',()=>{
 const clean=cleanLegacyHtml('<script>alert(1)</script><form action="https://evil.example"><input></form><a href="javascript:alert(1)">x</a><img src="/photo.jpg" onerror="alert(1)"><iframe src="https://evil.example"></iframe>')
 assert.doesNotMatch(clean,/<script|alert\(1\)|onerror|javascript:|<form|<input|src="https:\/\/evil/)
})
test('trusted training embeds work while new-tab links remain safe',()=>{
 const clean=cleanLegacyHtml('<iframe src="https://www.youtube-nocookie.com/embed/12345678901" allowfullscreen></iframe><a href="https://example.com" target="_blank">Read</a>')
 assert.match(clean,/youtube-nocookie.com/);assert.match(clean,/rel="noopener noreferrer"/)
})

const context = { title: 'CCTV training', image: (src: string) => (src.includes('missing') ? null : src), link: (href: string) => href }
const media = new Map([[1, { id: 1, url: 'https://cms.example/api/media/file/a.jpg', width: 1200, height: 800, alt: 'IMG_2023_1', mimeType: 'image/jpeg' }]])
const render = (source: string) => lexicalToHtml(toLexical(normalizeWordPress(source, context as any).blocks, () => 1), media)
test('a picture floated inside a sentence does not cut the sentence in two', () => {
 const html = render('The system has no purpose without<img src="/a.jpg" class="alignright"> an operator keeping watch over it.')
 assert.match(html, /<p>The system has no purpose without an operator keeping watch over it\.<\/p>/)
 assert.ok(html.indexOf('<figure') < html.indexOf('<p>'))
})
test('captions stay with their picture and disappear with a missing one', () => {
 assert.match(render('[caption align="alignleft"]<img src="/a.jpg"> Control room[/caption]'), /<figcaption>Control room<\/figcaption>/)
 assert.doesNotMatch(render('[caption]<img src="/missing.jpg"> Control room[/caption]\n\nText that stays.'), /Control room/)
})
test('repeated offer lines are removed and classic line breaks become paragraphs', () => {
 const html = render('First paragraph here.\n\nSecond paragraph here.<h2>(DONT PAY KES 20K ! PAY KES 5K LESS !)</h2><h2>Cameras</h2>Text about cameras.')
 assert.doesNotMatch(html, /PAY KES/i)
 assert.equal(html.match(/<p>/g)?.length, 3)
})
test('stored pages survive sanitising and never contain the CMS domain', () => {
 const html = render('<table><tr><th>Course</th><th>Fee</th></tr><tr><td>CCTV</td><td>KES 20,000</td></tr></table><img src="/a.jpg">')
 assert.equal(cleanLegacyHtml(html).includes('data-label="Fee"'), true)
 assert.doesNotMatch(html, /cms\.example/)
 assert.match(html, /alt=""/)
})
test('joining requirements beside a photo move to the end as one mended list',()=>{
 const out=render('<table><tbody><tr><td><p>REQUIREMENTS TO JOIN OUR COURSES AS A TRAINEE:<img src="/wp-content/uploads/a.jpg"></p><p>1. You don\'t need any specific qualifications, but employers may expect English, math, and at least one</p><p>2. Full Fee payment before joining any course</p><p>3. Ability to attend all sessions. Science subject, or a technical subject. Experience helps.</p></td></tr></tbody></table><h2>Introduction</h2><p>Living in a region where insecurity is a challenge.</p>')
 assert.ok(out.indexOf('Introduction')<out.indexOf('Requirements to join'));assert.match(out,/at least one science subject, or a technical subject/);assert.match(out,/Ability to attend all sessions\.<\/li>/)
})
