import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {missionCriteria,missionSharePath,missionAlertState,missionNextStep} from "../lib/ticket-mission-model.ts";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("ticket plan validates criteria and shares only public event identity",()=>{
 assert.deepEqual(missionCriteria("4","125.50"),{quantity:4,maximumPricePerTicket:125.5});
 assert.equal(missionCriteria("21","125"),undefined); assert.equal(missionCriteria("2","-1"),undefined);
 assert.equal(missionSharePath("Gtest"),"/ticket-plans?event=Gtest&src=friend");
 assert.equal(missionSharePath("https://evil.example"),"/ticket-plans");
});
test("source conflict prevents inferred sale access; confirmed outcomes remain fan-reported",()=>{
 const e={id:"Gtest",name:"Example",date:"2027-06-12",venue:"Venue",city:"City",sourceStatus:"provisional",sourceNotice:"Conflicting sale times",windows:[]};
 assert.equal(missionNextStep(e,"looking").title,"Confirm sale details");
 assert.equal(missionNextStep(e,"got_tickets").title,"Get ready for show day");
 assert.equal(missionAlertState([{status:"active",quantity:2,maximumPricePerTicket:100,verified:false,marketPreference:"primary",notificationPreference:"email"}],2,100),"pending");
});
test("home, welcome and event screens lead to a preview; no silent saving after sign-in",()=>{
 for(const p of ["app/(tabs)/index.tsx","app/welcome.tsx","app/event/[id].tsx"])assert.match(read(p),/TicketMissionHome|ticket-missions/);
 for(const p of ["app/auth.tsx","app/auth/native.tsx"]){assert.match(read(p),/await takeMissionReturn\(\)/);assert.match(read(p),/pathname: "\/ticket-missions"/);assert.doesNotMatch(read(p),/\/api\/ticket-plans/);}
 const screen=read("app/ticket-missions.tsx");
 assert.match(screen,/await rememberMissionReturn\(event.id,quantity,budget\)/);
 assert.match(screen,/latest\?\.alert==="active"/);
 assert.match(screen,/latest\?\.reminder==="on"/);
 assert.match(screen,/marketPreference:"primary"/);
 assert.match(screen,/plan\.fanEventId/);
 assert.match(read("lib/ticket-mission-return.ts"),/SecureStore/);
});
