import { getCollection, type CollectionEntry } from 'astro:content';

export const sections = {
  research: 'Research', projects: 'Projects', writing: 'Writing',
  courses: 'Courses', knowledge: 'Knowledge',
};
export type Section = keyof typeof sections;
const allSections = Object.keys(sections) as Section[];
export const keys = allSections.filter(key=>key!=='knowledge' || process.env.PAGES_BUILD!=='true');
export type Entry = CollectionEntry<'library'>;
export function sectionOf(entry: Entry) {
  const key = entry.id.split('/')[0] as Section;
  if (!allSections.includes(key) || !entry.id.includes('/')) {
    throw Error('Move '+entry.filePath+' into a section folder under content/ ('+keys.join(', ')+').');
  }
  return key;
}
export async function published() {
  const entries = await getCollection('library');
  const hiddenCourses = new Set(entries.filter(e=>e.data.draft && /^courses\/[^/]+$/.test(e.id)).map(e=>e.id));
  return entries.filter(entry=>!entry.data.draft && keys.includes(sectionOf(entry))
    && !hiddenCourses.has(entry.id.split('/').slice(0,2).join('/')))
    .sort((a,b) => Number(a.data.sample) - Number(b.data.sample)
    || b.data.priority - a.data.priority
    || (b.data.date?.getTime() ?? 0) - (a.data.date?.getTime() ?? 0)
    || a.id.localeCompare(b.id));
}
// ISO dates sort alongside year-only publications without inventing a month or day.
function publicationDate({data}: Entry) {
  return data.date?.toISOString() ?? data.label?.match(/\b\d{4}$/)?.[0] ?? '';
}
export function newestPublicationFirst(a: Entry,b: Entry) {
  return publicationDate(b).localeCompare(publicationDate(a));
}
export function label(entry: Entry) {
  const {label,category,date} = entry.data;
  const folder = entry.id.split('/')[1];
  const inferred = sectionOf(entry)==='writing' && entry.id.split('/').length > 2
    ? (folder === 'ai' ? 'Artificial Intelligence' : folder.replaceAll('-', ' ')) : '';
  return label || category || inferred || date?.getUTCFullYear() || sections[sectionOf(entry)];
}
