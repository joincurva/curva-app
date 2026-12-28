import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {missionCriteria,missionSharePath,missionAlertState,missionNextStep,missionSaleFocus,missionCalendarPath,priorityMission,missionEventPassed} from "../lib/ticket-mission-model.ts";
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

test("sale-day phases, calendar and home priorities match web behavior",()=>{
 const start=Date.parse("2027-01-08T14:00:00Z"),now=start-30*60000;
 const window={label:"General on-sale",start:new Date(start).toISOString(),kind:"onsale",timeZone:"America/New_York"};
 const e={id:"Gtest",name:"Example",date:"2027-06-12",venue:"Venue",city:"NY",sourceStatus:"reported",checkedAt:new Date(start-2*86400000).toISOString(),eventTimeZone:"America/New_York",windows:[window]};
 assert.equal(missionSaleFocus(e,"looking",now).phase,"imminent");
 assert.equal(missionSaleFocus(e,"looking",start).phase,"start-passed");
 assert.equal(missionSaleFocus({...e,windows:[],recentWindow:window},"still_looking",start+60000).phase,"start-passed");
 assert.equal(missionSaleFocus({...e,sourceStatus:"provisional"},"looking",now),undefined);
 assert.equal(missionSaleFocus({...e,checkedAt:undefined},"looking",now),undefined);
 assert.equal(missionSaleFocus(e,"got_tickets",now),undefined);
 assert.equal(missionCalendarPath(e,missionSaleFocus(e,"looking",start),start),undefined);
 assert.match(missionCalendarPath(e,missionSaleFocus(e,"looking",now),now),/eventId=Gtest/);
 const mk=(event,outcome="looking")=>({event,outcome,updatedAt:"2027-01-08",quantity:2,maximumPricePerTicket:null,alert:"none",reminder:"off"});
 assert.equal(priorityMission([mk({...e,id:"past",date:"2027-01-06"}),mk({...e,id:"canceled",saleStatus:"cancelled"}),mk({...e,id:"secured"},"got_tickets"),mk(e)],now).event.id,e.id);
 assert.equal(missionEventPassed({...e,date:"2027-01-08",eventTimeZone:"America/Los_Angeles"},Date.parse("2027-01-09T04:00:00Z")),false);
 const screen=read("app/ticket-missions.tsx");
 assert.match(screen,/Linking.openURL\(config.apiUrl\+calendar\)/);
 assert.match(screen,/A listed time does not establish availability/);
});

test("recovery preserves exact criteria, explicit confirmation and monitoring status",async()=>{
 const {missionMutationConfirmed,missionAlertHealth,recoveryPath}=await import("../lib/ticket-mission-model.ts");
 const event={id:"Gtest",name:"Example",date:"2027-06-12",venue:"Venue",city:"City",sourceStatus:"reported",windows:[]};
 const plan={event,outcome:"looking",quantity:4,maximumPricePerTicket:125,alert:"active",reminder:"off",updatedAt:"2026-12-28"};
 assert.equal(missionMutationConfirmed({action:"save",eventId:"Gtest",quantity:4,maximumPricePerTicket:125},[plan]),true);
 assert.equal(missionMutationConfirmed({action:"save",eventId:"Gtest",quantity:2,maximumPricePerTicket:125},[plan]),false);
 assert.equal(missionMutationConfirmed({action:"outcome",eventId:"Gtest",outcome:"got_tickets"},[{...plan,outcome:"got_tickets"}]),false);
 assert.equal(recoveryPath("Gtest"),"/api/ticket-plans/recovery?eventId=Gtest");
 const alert={quantity:4,maximumPricePerTicket:125,status:"active",marketPreference:"primary",notificationPreference:"email",verified:true};
 assert.equal(missionAlertHealth([alert],4,125)?.state,"waiting");
 assert.equal(missionAlertHealth([alert],3,125),undefined);
 const screen=read("app/ticket-missions.tsx"),panel=read("components/ticket-recovery.tsx");
 assert.match(screen,/params:\{eventId:id,quantity,budget,recovery:"1"\}/);
 assert.match(screen,/missionMutationConfirmed\(body,latest.plans\)/);
 assert.match(screen,/rememberMissionReturn\(event.id,quantity,budget,true\)/);
 assert.match(read("lib/ticket-mission-return.ts"),/i.recovery===true/);
 assert.match(panel,/Alerts are not transferred or enabled automatically/);
 assert.doesNotMatch(panel,/method:"POST"|ticket-alerts/);
});

test("native presale cached home conflict is suppressed without suppressing away dates",async()=>{
 const {safeNativeSales,provisionalHomeSale}=await import("../lib/sale-source.ts");
 const home={id:"home",name:"Inter Miami CF vs Example",venue:"Nu Stadium"};
 const away={id:"away",name:"Inter Miami CF vs Example",venue:"Other Stadium"};
 assert.equal(provisionalHomeSale(home),true);assert.equal(provisionalHomeSale(away),false);
 assert.deepEqual(safeNativeSales([{key:"sale",dates:[home,away]}])[0].dates,[away]);
 assert.deepEqual(safeNativeSales([{key:"sale",dates:[home]}]),[]);
 assert.match(read("lib/api.ts"),/safeNativeSales\(r.sales\)/);
 assert.match(read("app/sale/[key].tsx"),/exactSale\(safeNativeSales\(\[parsed\]\)/);
 assert.match(read("lib/remind.ts"),/if\(provisionalHomeSale\(date\)\)/);
 assert.match(read("app/presales/[performer].tsx"),/Check home sale timing/);
 assert.match(read("app/ticket-missions.tsx"),/setEntityId\(selection.entityId\)/);
});
