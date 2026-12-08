export function getImage(src:string,{modifiers}:any) {
 // Payload generates named renditions on upload. Never send an untrusted URL to an image proxy.
 return {url:src}
}
export default () => ({getImage})
