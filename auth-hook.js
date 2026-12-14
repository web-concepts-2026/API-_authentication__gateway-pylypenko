import { verifyToken } from './jwt.js';
export async function requireToken(request, reply){
    const [scheme, token] = (request.headers.authorization ?? '').split(' ');

    if(scheme !== 'Bearer' || !token){
        return reply.code(401).send({error:"Authorization header must be: Bearer <token>"});

    }
    try{
        request.user = verifyToken(token, process.env.JWT_SECRET, Math.floor(Date.now() / 1000));

    }
    catch(error){
return reply.code(401).send({error: error.message});

}
}