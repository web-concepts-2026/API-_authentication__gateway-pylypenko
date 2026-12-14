import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {signToken} from './jwt.js';

import {gatewayRoutes} from './gateway.js';


const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function buildApp(options={}) {
    const app = Fastify({ logger: true, ...options});

    app.register(fastifyStatic, {
        root: path.join(__dirname, 'public')
    });
app.post('/auth', async (request, reply)=> {
    const {login, password}=request.body ?? {};
    if (login!==process.env.AUTH_LOGIN || password !== process.env.AUTH_PASSWORD){
        return reply.code(401).send({error: "Invalid login or password! "});

    }
    const now =Math.floor(Date.now()/1000);
    const token =signToken({login, iat: now, exp:now+ 15 * 60},  process.env.JWT_SECRET);
return { token };
});

app.register(gatewayRoutes, { prefix: '/api'});
    return app;
}
