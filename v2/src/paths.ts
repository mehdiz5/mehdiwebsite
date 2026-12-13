// The local preview lives at / and GitHub Pages serves a project subdirectory.
const prefix = import.meta.env.BASE_URL.replace(/\/$/, '');
export const url = (path:string) => /^\/(?!\/)/.test(path) ? prefix + path : path;
