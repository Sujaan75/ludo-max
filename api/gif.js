export default async function handler(req,res){
  const q=String(req.query.q||'').slice(0,50);
  const r=await fetch(`https://api.giphy.com/v1/gifs/search?api_key=${process.env.GIPHY_API_KEY}&rating=g&limit=12&q=${encodeURIComponent(q)}`);
  if(!r.ok)return res.status(502).json([]);
  res.setHeader('Cache-Control','s-maxage=300');
  res.json((await r.json()).data.map(g=>g.images.fixed_width_small.url));
}
