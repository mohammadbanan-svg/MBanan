// Read-only catalog checks for the Academy maintenance pilot. Node 18+; no dependencies.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const {events} = JSON.parse(read('academy-data.json'));
const school = read('academy.html');
const fa = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year:'numeric', month:'long', day:'numeric', timeZone:'UTC' });
const normalized = s => s.replace(/[۰-۹]/g, x => '۰۱۲۳۴۵۶۷۸۹'.indexOf(x)).replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/\b0(\d)\b/g,'$1').normalize('NFC');
const byType = {public:0,provider:0,none:0};
const ids = new Set(), urls = new Set(), missing = [];
for (const e of events) {
  assert.match(e.id,/^[a-z0-9-]+$/);
  assert(!ids.has(e.id),e.id + ': duplicate ID');
  ids.add(e.id);
  assert.equal(e.status,'past',e.id+' belongs in the event listing, not Academy');
  assert.match(e.sortDate,/^\d{4}-\d{2}-\d{2}$/);
  const date = new Date(e.sortDate+'T00:00:00Z');
  assert.equal(date.toISOString().slice(0,10),e.sortDate,e.id+': invalid date');
  assert(normalized(e.date).includes(normalized(fa.format(date))),e.id+': label and ISO date disagree');
  assert(Object.hasOwn(byType,e.recording),e.id+': unknown access type');
  byType[e.recording]++;
  assert.equal(e.archiveKind,e.recording==='none'?'materials':'recordings',e.id);
  assert(e.links.length,e.id+': missing source link');
  for (const link of [...e.links,...(e.materials??[])]) {
    const u = new URL(link.url);
    assert(u.protocol==='https:' && !u.username && !u.password,e.id+': invalid public link');
    assert(link.label.trim(),e.id+': missing link label');
    urls.add(link.url);
  }
  for (const l of e.materials??[]) {
    assert.match(l.url,/^https:\/\/(?:t\.me\/MBanan\/\d+|my\.uupload\.ir\/dl\/[A-Za-z0-9]+|www\.aparat\.com\/v\/[A-Za-z0-9]+)$/,e.id+': link is silently omitted by the Academy session renderer; review its host');
  }
  if(e.recording==='provider') {
    assert(e.links.some(l => /^(?:www\.)?(?:jasazeh\.ir|sabzsaze\.com)$/.test(new URL(l.url).hostname)),e.id+': missing verified publisher page; review before adding a host');
    assert(!(e.materials??[]).some(l => /\.(mp4|zip|rar)(?:[?#]|$)/i.test(l.url)),e.id+': provider-only entry directly links a media file');
  }
  if(e.thumbnail) {
    assert.match(e.thumbnail.image,/^\.\/assets\/academy\/[a-z0-9-]+\.webp$/i);
    const file = fs.statSync(path.join(root,e.thumbnail.image));
    assert(file.isFile() && file.size>0,e.id+': missing thumbnail bytes');
    assert(e.thumbnail.alt?.trim() && new URL(e.thumbnail.source).protocol==='https:',e.id+': no accessible/source information');
  } else missing.push(e.id);
}
for (const label of ['رایگان','دسترسی با خرید دوره','فقط پوستر یا فایل']) assert(school.includes(label));
console.log(JSON.stringify({ records:events.length, byType, uniqueLinks:urls.size, withoutThumbnail:missing },null,2));
