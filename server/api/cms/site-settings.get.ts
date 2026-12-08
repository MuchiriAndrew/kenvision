export default defineEventHandler(async(event):Promise<any>=>publicCms(event,'/api/globals/site-settings?depth=2'))
