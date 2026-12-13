import type { Entry } from './library';

export function humanize(slug:string) {
  return slug.replaceAll('-',' ').replace(/^./,c=>c.toUpperCase());
}

export function curricula(entries:Entry[]) {
  const groups = new Map<string,Entry[]>();
  for (const entry of entries) {
    const [section,folder] = entry.id.split('/');
    if (section!=='courses') continue;
    const path = section+'/'+folder;
    const group = groups.get(path) ?? [];
    group.push(entry);
    groups.set(path,group);
  }
  return [...groups].map(([path,items])=>{
    const overview = items.find(item=>item.id===path);
    const chapters = items.filter(item=>item!==overview)
      .sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}));
    const first = overview ?? chapters[0];
    return {
      path,overview,chapters,first,
      title:overview?.data.title ?? humanize(path.split('/')[1]),
    };
  });
}
export type Curriculum = ReturnType<typeof curricula>[number];
