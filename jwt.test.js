import test from 'node:test';
import assert from 'node:assert/strict';
import {signToken, verifyToken} from './jwt.js';

const SECRET= 'test-secret';
const NOW = 1700000000;
function makeToken(payload={}){
    return signToken({login:'student', iat:NOW, exp: NOW + 900, ...payload}, SECRET);

}
test('signToken creates a token of three parts', ()=> {
    assert.equal(makeToken().split('.').length, 3);

});
test('verifyToken returns the payload of a valid token', ()=>{
    const payload =verifyToken(makeToken(), SECRET, NOW);
    assert.equal(payload.login, 'student');
    assert.equal(payload.iat, NOW);
    assert.equal(payload.exp, NOW+900);
} );
test('the token lives 15 minutes', () => {
    const payload = verifyToken(makeToken(), SECRET, NOW);
    assert.equal(payload.exp-payload.iat, 15*60);

});
test('verifyToken accepts the tokn one second before it expires', () => {
    assert.ok(verifyToken(makeToken(), SECRET, NOW+899));

});
test('verifyToken rejects an expired token signed token', () => {
    assert.throws(() => verifyToken(makeToken(), SECRET, NOW+900));
});
test('verifyToken rejects a token signed with another secret', () => {
    assert.throws(() => verifyToken(makeToken(), 'other-secret', NOW));
});
test('verifyToken rejects a malformed token', () => {
    assert.throws(() => verifyToken('not-a-token', SECRET, NOW));

});
test('verifyToken rejects a tampered payload', () => {
    const parts = makeToken().split('.');
    parts[1] = Buffer.from(JSON.stringify({login: 'admin',iat: NOW, exp: NOW + 900 })).toString('base64url');
    assert.throws(() => verifyToken(parts.join('.'), SECRET, NOW));
});

