import test from "node:test";
import assert from "node:assert/strict";
import { freshTicketPlanReturn, isBonJoviSale, isOfficialPlanUrl, otherPlanSales, ticketPlanFor, withoutPlanDates } from "../lib/ticket-plan.ts";
const plan = { version: 1, webPath: "/ticket-plan/bon-jovi", registration: { signupUrl:"https://www.bonjovi.com/live", sourceUrl:"https://www.bonjovi.com/updates", checkedOn:"2026-12-24", detail:"Deadline unverified" }, cities:[{ eventDate:"2027-07-17", city:"Washington", region:"DC", venue:"Nationals Park", dateLabel:"Jul 17", timeZone:"America/New_York", officialInfoUrl:"https://www.mlb.com/nationals/tickets/concerts/bon-jovi", windows:[{label:"Artist",kind:"presale",status:"conflict",detail:"Official sources disagree",sources:["https://www.ticketmaster.com/event/abc"],checkedOn:["2026-12-24"]}]}] };
test("native plan contract is versioned and refuses untrusted links",()=>{
  assert.deepEqual(ticketPlanFor(plan,"bon-jovi"),plan);
  assert.equal(ticketPlanFor({...plan,version:2},"bon-jovi"),undefined);
  assert.equal(ticketPlanFor(plan,"other"),undefined);
  assert.equal(ticketPlanFor({...plan,registration:{...plan.registration,signupUrl:"https://www.bonjovi.com.evil.test"}},"bon-jovi"),undefined);
  for(const url of ["http://www.bonjovi.com/live","https://user@www.bonjovi.com/live","https://evil.example","javascript:alert(1)"]) assert.equal(isOfficialPlanUrl(url),false);
});
test("reviewed city days cannot repeat an unverified provider window",()=>{
  const a={date:"2027-07-17",id:"DC"},b={date:"2027-07-21",id:"Chicago"};
  assert.deepEqual(withoutPlanDates([a,b],plan),[b]);
  assert.deepEqual(otherPlanSales([{key:"both",dates:[a,b]},{key:"only",dates:[a]}],plan),[{key:"both",dates:[b]}]);
  assert.deepEqual(otherPlanSales([{key:"both",dates:[a,b]}]),[{key:"both",dates:[a,b]}]);
});
test("only recent explicit plan auth return survives",()=>{
  const now=Date.parse("2026-12-24T16:00:00Z");
  assert.equal(freshTicketPlanReturn(String(now-20*60*1000),now),true);
  for(const value of [null,"garbage",String(now+1),String(now-31*60*1000)]) assert.equal(freshTicketPlanReturn(value,now),false);
});

test("only matching artist sales can be replaced by reviewed plan data",()=>{assert.equal(isBonJoviSale({title:"Bon Jovi Forever Tour",performer:"Bon Jovi"}),true);assert.equal(isBonJoviSale({title:"Another Artist"}),false);assert.equal(isBonJoviSale({title:"Bon Jovi tribute"}),false)});
