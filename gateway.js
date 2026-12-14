import { requireToken } from './auth-hook.js';
export async function gatewayRoutes(app){
    app.addHook('onRequest', requireToken);
    app.get("/products", async (request, reply)=>{
        const query = new URLSearchParams(request.query).toString();
        const url =  `${process.env.API_BASE_URL}/api/products?${query}`;
         try{
            const response = await fetch(url);
            if(!response.ok){
                 return reply.code(502).send({error: `External API responded with status ${response.status}`});
            }
            return await response.json();
         }
         catch{
            return reply.code(502).send({error: 'External API is unavailable'});

         }
    });


}