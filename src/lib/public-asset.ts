/** Resolve repository-local assets for both Lovable and a GitHub Pages project subpath. */
export function withBasePath(path:string,base:string){
  if(/^(?:https?:)?\/\//.test(path)||path.startsWith("data:"))return path;
  const prefix=base.endsWith("/")?base:`${base}/`;
  return `${prefix}${path.replace(/^\/+/,"")}`;
}
export function publicAsset(path:string){return withBasePath(path,import.meta.env.BASE_URL||"/");}
