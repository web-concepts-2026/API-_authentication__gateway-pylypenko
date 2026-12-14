import crypto from 'node:crypto';
const HEADER ={alg: 'HS256', typ:'JWT'};
function encode(value){
    return Buffer.from(JSON.stringify(value)).toString('base64url');
}
function createSignature(data, secret){
    return crypto.createHmac('sha256', secret).update(data).digest('base64url');

}
export function signToken(payload, secret)
{
const data = `${encode(HEADER)}.${encode(payload)}`;
return `${data}.${createSignature(data,secret)}`;
}
export function verifyToken(token, secret, nowInSeconds){
const parts=String(token).split('.');
if(parts.length!==3){
    throw new Error('Token malformed');
}
const [header, body, signature]=parts;
if(signature!==createSignature(`${header}.${body}`, secret)){
  throw new Error('Signature doesn`t match');
}
let payload;
try{
    payload=JSON.parse(Buffer.from(body, 'base64url').toString('utf8') );

}
catch {
       throw new Error('Payload is malformed');
 
}
if (typeof payload.exp!=='number' ||payload.exp<=nowInSeconds)
{
        throw new Error('Token has expired');

}
return payload;
}

