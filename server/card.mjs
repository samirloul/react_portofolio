const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export async function card(run,origin,lang,id){
 if(!['nl','ar','en'].includes(lang)||!/^[a-f0-9]{40}$/.test(id))throw Error('Missing')
 const {kind,name,closed}=await run({action:'play',id})
 const t=(nl,en,ar)=>({nl,en,ar})[lang]
 const title=closed?'Bearly Friends':escape(name)+' '+(kind==='hug'?
 t('stuurt je een knuffel','sent you a hug','بعتلك حضن'):
 t('heeft iets voor je achtergelaten','left you a surprise','تركلك مفاجأة'))
 const description=t('Open je verrassing bij Bruno en Lucia.','Open your surprise with Bruno and Lucia.','افتح مفاجأتك مع برونو ولوسيا.')
 const site=escape(new URL(origin).origin)
 return `<!doctype html><html lang="${lang}" dir="${lang==='ar'?'rtl':'ltr'}"><head>
 <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">
 <title>${title}</title><meta property="og:title" content="${title}">
 <meta property="og:type" content="website"><meta property="og:site_name" content="Bearly Friends">
 <meta property="og:description" content="${description}"><meta property="og:image" content="${site}/bear/letter.jpg">
 <meta name="twitter:card" content="summary_large_image">
 <style>body{background:#fff3ec;color:#4a2035;font:18px system-ui;text-align:center;margin:10vh auto;padding:20px;max-width:500px;overflow-wrap:anywhere}img{width:100%;border-radius:28px}a{color:inherit}</style></head>
 <body><a href="${site}/games#play/${id}"><img src="${site}/bear/letter.jpg" alt=""><h1>${title}</h1>${description}</a>
 <script>location.replace(document.querySelector('a').href)</script></body></html>`
}
