import test from 'node:test'
import assert from 'node:assert/strict'
import {cleanLegacyHtml} from '../../src/lib/wordpress/html'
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
