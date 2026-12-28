import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolveRuntimeConfig, assertQARequestAllowed } from '../lib/runtime-config.ts';
const read = path => readFileSync(new URL('../'+path, import.meta.url), 'utf8');
const base = JSON.parse(read('app.json')).expo;
const require = createRequire(import.meta.url);
const configure = require('../app.config.js');
const preview = 'https://curva-123456789-curva3.vercel.app'; // synthetic; never contacted
function withEnv(env, callback) {
  const keys = ['CURVA_BUILD_VARIANT','CURVA_QA_API_URL','EAS_BUILD_PROFILE'];
  const previous = Object.fromEntries(keys.map(k => [k,process.env[k]]));
  try { for(const k of keys) env[k] === undefined ? delete process.env[k] : process.env[k]=env[k]; return callback(); }
  finally { for(const k of keys) previous[k] === undefined ? delete process.env[k] : process.env[k]=previous[k]; }
}
test('shipping build is unchanged; QA is a separate internal app with no live links or Apple auth',()=>{
  const prod=withEnv({},()=>configure({config:base})); assert.deepEqual(prod,base);
  const qa=withEnv({CURVA_BUILD_VARIANT:'qa',EAS_BUILD_PROFILE:'qa',CURVA_QA_API_URL:preview},()=>configure({config:base}));
  assert.equal(qa.name,'Curva QA');assert.notEqual(qa.scheme,base.scheme);assert.notEqual(qa.ios.bundleIdentifier,base.ios.bundleIdentifier);
  assert.deepEqual(qa.ios.associatedDomains,[]);assert.equal(qa.ios.usesAppleSignIn,false);assert.equal(qa.extra.appleSignIn,false);
  assert.equal(qa.extra.apiUrl,preview);assert.equal(qa.extra.pushDeliveryEnabled,false);assert.equal(qa.extra.qaReadOnly,true);
  assert.equal(JSON.parse(read('eas.json')).build.qa.distribution,'internal');assert.equal(JSON.parse(read('eas.json')).submit.qa,undefined);
});
test('QA config fails closed for missing, live, mutable, wrong-team or credential-bearing origins',()=>{
  for(const origin of [undefined,'https://joincurva.com','https://curva-tawny.vercel.app','https://curva-git-staging-curva3.vercel.app','https://curva-123456789-other.vercel.app','http://curva-123456789-curva3.vercel.app',preview+'?token=x',preview+'/api','https://user:secret@curva-123456789-curva3.vercel.app']){
    assert.throws(()=>withEnv({CURVA_BUILD_VARIANT:'qa',CURVA_QA_API_URL:origin},()=>configure({config:base})),/QA requires/);
  }
  assert.throws(()=>withEnv({CURVA_BUILD_VARIANT:'production',EAS_BUILD_PROFILE:'qa'},()=>configure({config:base})),/must agree/);
  assert.throws(()=>withEnv({CURVA_BUILD_VARIANT:'qa',EAS_BUILD_PROFILE:'production',CURVA_QA_API_URL:preview},()=>configure({config:base})),/must agree/);
});
test('runtime never defaults to production; read-only QA accepts only an immutable preview',()=>{
  assert.deepEqual(resolveRuntimeConfig(base.extra),{apiUrl:'https://joincurva.com',environment:'production',pushDeliveryEnabled:true,qaReadOnly:false});
  assert.deepEqual(resolveRuntimeConfig({apiUrl:preview,environment:'qa',qaReadOnly:true,pushDeliveryEnabled:false}),{apiUrl:preview,environment:'qa',pushDeliveryEnabled:false,qaReadOnly:true});
  for(const x of [undefined,{}, {environment:'qa',apiUrl:'https://joincurva.com',qaReadOnly:true,pushDeliveryEnabled:false}, {environment:'qa',apiUrl:preview,qaReadOnly:true,pushDeliveryEnabled:true},{environment:'production',apiUrl:preview}])assert.throws(()=>resolveRuntimeConfig(x));
});
test('QA never attaches a user token, accepts a request body or permits writes',()=>{
  assert.doesNotThrow(()=>assertQARequestAllowed(true,{}));assert.doesNotThrow(()=>assertQARequestAllowed(true,{method:'HEAD'}));
  for(const init of [{method:'POST'},{method:'DELETE'},{method:'PATCH'},{headers:{Authorization:'Bearer fake'}},{body:'{}'}])assert.throws(()=>assertQARequestAllowed(true,init),/read-only/);
  assert.throws(()=>assertQARequestAllowed(true,{},'synthetic-token'),/read-only/);assert.doesNotThrow(()=>assertQARequestAllowed(false,{method:'POST'},'synthetic-token'));
});
test('QA blocks install/step signals, sharing, reviews, push registration and sign-in before side effects',()=>{
  assert.match(read('lib/api.ts'),/assertQARequestAllowed\(config.qaReadOnly, init, token\)/);
  assert.match(read('lib/api.ts'),/redirect: "error" as const, credentials: "omit" as const/);
  for(const path of ['lib/install.ts','lib/share.ts','lib/review.ts'])assert.match(read(path),/if \(config.qaReadOnly\) return/);
  assert.match(read('lib/push.ts'),/if \(!config.pushDeliveryEnabled\) return/);
  assert.match(read('lib/session.tsx'),/if \(config.qaReadOnly\) \{ setReady\(true\); return; \}/);
  assert.match(read('app/auth.tsx'),/if \(config.qaReadOnly\) return/);
});
