// Screen URLs are views of the same demo, not separate search-result pages.
export async function demoIndexingResponse(response,request){
 const url=new URL(request.url);
 if(request.method!=='GET'||!response.ok||!['/','/index','/index/','/index.html'].includes(url.pathname)||!response.headers.get('Content-Type')?.includes('text/html'))return response;
 if(!['view','industry','demo'].some(key=>url.searchParams.has(key)))return response;
 const html=await response.text();
 const updated=html.replace('</head>','<meta name="robots" content="noindex, follow"></head>');
 const headers=new Headers(response.headers);
 headers.delete('Content-Length');
 headers.delete('ETag');
 return new Response(updated,{status:response.status,statusText:response.statusText,headers});
}
