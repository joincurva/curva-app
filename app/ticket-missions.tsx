import React, { useCallback, useRef, useState } from "react";
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { TicketRecovery } from "../components/ticket-recovery";
import { Body, Button, Card, Heading, Input, Screen, State, Title } from "../components/ui";
import { getEvents, request } from "../lib/api";
import { useSession } from "../lib/session";
import { openOfficialTickets } from "../lib/official";
import { shareWithFriend } from "../lib/share";
import { rememberMissionReturn } from "../lib/ticket-mission-return";
import { alertLabel, missionCriteria, missionMutationConfirmed, missionNextStep, missionSaleFocus, missionCalendarPath, missionEventPassed, missionDisrupted, missionSourceCurrent, missionSharePath, outcomeLabels, validMissionId, type MissionOutcome, type MissionMutation, type MissionResponse } from "../lib/ticket-mission-model";
import type { Event } from "../lib/types";
import { useNow } from "../lib/time";
import { config } from "../lib/config";
import { colors, space } from "../lib/theme";

const dateLabel = (value:string) => /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value+"T12:00:00Z").toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric",timeZone:"UTC"}) : "Date to be confirmed";
const windowLabel = (start:string,timeZone:string) => new Date(start).toLocaleString("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZone,timeZoneName:"short"});

export default function TicketMissions(){
  const {session,ready}=useSession();
  const params=useLocalSearchParams<{eventId?:string;quantity?:string;budget?:string;recovery?:string}>();
  const eventId=validMissionId(params.eventId)?params.eventId:undefined;
  const [loaded,setLoaded]=useState<{owner?:string;result:MissionResponse}>();
  const data=loaded?.owner===session?.user.id?loaded?.result:undefined;
  const [quantity,setQuantity]=useState("2"), [budget,setBudget]=useState("");
  const [query,setQuery]=useState(""), [city,setCity]=useState("");
  const [entityId,setEntityId]=useState<string>();
  const [results,setResults]=useState<Event[]|undefined>();
  const [choices,setChoices]=useState<{entities:{id:string;name:string;city?:string}[];locations:{canonicalName:string}[]}>();
  const [loading,setLoading]=useState(true), [busy,setBusy]=useState(false), [searching,setSearching]=useState(false);
  const [error,setError]=useState(""), [searchError,setSearchError]=useState(""), [notice,setNotice]=useState("");
  const owner=useRef<string|undefined>(undefined); owner.current=session?.user.id;
  const generation=useRef(0), inFlight=useRef(false);
  const hydrated=useRef("");
  const screenKey=`${session?.user.id??"guest"}:${eventId??"all"}`;
  const load=useCallback(async (hydrate=false)=>{
    const id=++generation.current, user=session?.user.id;
    setError("");
    const current=()=>id===generation.current&&owner.current===user;
    if(hydrate){setLoading(true);setError("");setLoaded(undefined);}
    try {
      const r=await request<MissionResponse>(`/api/ticket-plans${eventId?`?eventId=${encodeURIComponent(eventId)}`:""}`,{},session?.token);
      if(r.version!==1||!Array.isArray(r.plans))throw new Error("Ticket plans are not available in this build yet.");
      if(!current())return;
      if(hydrate){
        const p=r.plans.find(x=>x.event.id===eventId);
        const draft=!p&&typeof params.quantity==="string"&&typeof params.budget==="string"&&missionCriteria(params.quantity,params.budget);
        setQuantity(draft?params.quantity!:String(p?.quantity??2));
        setBudget(draft?params.budget!:p?.maximumPricePerTicket==null?"":String(p.maximumPricePerTicket));
      }
      hydrated.current=screenKey;setLoaded({owner:user,result:r}); return r;
    } catch(e){if(current())setError(e instanceof Error?e.message:"Ticket plans unavailable.");throw e;}
    finally{if(current())setLoading(false);}
  },[eventId,session,params.quantity,params.budget,screenKey]);
  useFocusEffect(useCallback(()=>{if(ready)void load(hydrated.current!==screenKey).catch(()=>undefined);return()=>{generation.current++;};},[load,ready,screenKey]));
  const plan=data?.plans.find(p=>p.event.id===eventId), event=data?.preview??plan?.event;
  const now=useNow();
  const focus=event?missionSaleFocus(event,plan?.outcome??"looking",now):undefined;
  const calendar=event?missionCalendarPath(event,focus,now):undefined;
  const actionable=!!event&&!missionEventPassed(event,now)&&!missionDisrupted(event);
  const next=event?missionNextStep(event,plan?.outcome??"looking",now):undefined;
  const criteria=missionCriteria(quantity,budget), dirty=!!plan&&(!criteria||criteria.quantity!==plan.quantity||criteria.maximumPricePerTicket!==plan.maximumPricePerTicket);
  const openPlan=(id:string)=>router.push({pathname:"/ticket-missions",params:{eventId:id}});
  async function search(selection?:{entityId?:string;name?:string;location?:string}){
    if(query.trim().length<2||searching)return;
    setSearching(true);setSearchError("");setResults(undefined);setChoices(undefined);
    try{
      const location=selection?.location??city.trim(),name=selection?.name??query.trim();
      if(selection?.location)setCity(location);if(selection?.name)setQuery(name);if(selection?.entityId)setEntityId(selection.entityId);
      const r=await getEvents(new URLSearchParams({q:name,country:"US",...(location?{location}:{}),...((selection?.entityId??entityId)?{entity:(selection?.entityId??entityId)!}:{})}));
      if(r.meta?.requiresClarification||r.meta?.locationResolutionStatus==="ambiguous"||r.meta?.locationResolutionStatus==="not-found"){
        setChoices({entities:(r.entityOptions??[]).filter(o=>validMissionId(o.id)),locations:r.locationOptions??[]});
        return;
      }
      setResults(r.events.filter(e=>validMissionId(e.id)));
    }catch(e){setSearchError(e instanceof Error?e.message:"Search unavailable.");}
    finally{setSearching(false);}
  }
  async function mutate(body:MissionMutation,message:string){
    if(!session||inFlight.current)return;
    inFlight.current=true;setBusy(true);setError("");setNotice("");
    const user=session.user.id;
    try{
      const response=await request<{removed?:boolean}>("/api/ticket-plans",{method:"POST",body:JSON.stringify(body)},session.token);
      if(owner.current!==user)return;
      if(body.action==="remove"){
        if(!response.removed)throw new Error("Removal could not be confirmed.");
        router.replace("/ticket-missions");return;
      }
      const latest=await load();
      if(latest&&owner.current===user){
        if(!missionMutationConfirmed(body,latest.plans))throw new Error("Your exact saved state could not be confirmed. Review and try again.");
        setNotice(message);
      }
    }catch(e){if(owner.current===user)setError(e instanceof Error?e.message:"Change could not be confirmed.");}
    finally{inFlight.current=false;setBusy(false);}
  }
  async function save(){
    if(!event||!criteria||(!plan&&!actionable))return;
    if(!session){
      try{if(params.recovery==="1")await rememberMissionReturn(event.id,quantity,budget,true);else await rememberMissionReturn(event.id,quantity,budget);router.push("/auth");}
      catch(e){setError(e instanceof Error?e.message:"Could not retain preferences. Try again.");}
      return;
    }
    await mutate({action:"save",eventId:event.id,...criteria,source:params.recovery==="1"?"ios-recovery":"ios"},"Ticket plan saved to your account. Alerts are separate.");
  }
  function chooseRecovery(id:string){
    if(!criteria||!validMissionId(id)||!event||event.id===id)return;
    router.push({pathname:"/ticket-missions",params:{eventId:id,quantity,budget,recovery:"1"}});
  }
  async function enableAlert(){
    if(!session||!plan||!event||!actionable||dirty||plan.alert!=="none"||inFlight.current)return;
    inFlight.current=true;setBusy(true);setError("");setNotice("");
    const user=session.user.id;
    try{
      await request("/api/ticket-alerts",{method:"POST",body:JSON.stringify({query:event.name.slice(0,80),eventId:event.id,eventName:event.name.slice(0,160),venue:event.venue.slice(0,160),city:event.city.slice(0,100),countryCode:"US",quantity:plan.quantity,maximumPricePerTicket:plan.maximumPricePerTicket??undefined,marketPreference:"primary",notificationPreference:"email"})},session.token);
      const latest=(await load())?.plans.find(p=>p.event.id===event.id);
      if(owner.current===user)setNotice(latest?.alert==="active"?"Matching email alert enabled. Delivery depends on supported changes.":"Alert state is not confirmed. Review your alerts.");
    }catch(e){await load().catch(()=>undefined);if(owner.current===user)setError(e instanceof Error?e.message:"Alert could not be confirmed.");}
    finally{inFlight.current=false;setBusy(false);}
  }
  async function enableReminders(){
    if(!session||!plan||!event||!actionable||!missionSourceCurrent(event,Date.now())||!event.windows.some(w=>Date.parse(w.start)>Date.now())||inFlight.current)return;
    inFlight.current=true;setBusy(true);setError("");setNotice("");
    const user=session.user.id;
    try {
      await request("/api/fan-events",{method:"POST",body:JSON.stringify({provider:"ticketmaster",providerEventId:event.id,eventName:event.name,eventDate:event.date,venueName:event.venue,city:event.city,officialUrl:event.officialUrl,state:"SAVED",source:"fan-declared",sourceReference:"app-ticket-mission",reminderIntent:"enable"})},session.token);
      const latest=(await load())?.plans.find(p=>p.event.id===event.id);
      if(owner.current===user)setNotice(latest?.reminder==="on"?"Sale-time reminders enabled. Eligibility and delivery are not confirmed.":"Reminder state is not confirmed. Review My Events.");
    }catch(e){if(owner.current===user)setError(e instanceof Error?e.message:"Reminder could not be confirmed.");}
    finally{inFlight.current=false;setBusy(false);}
  }
  function outcome(next:MissionOutcome){if(event)void mutate({action:"outcome",eventId:event.id,outcome:next},next==="got_tickets"?"Marked as going in My Shows. Review any separate email alert you no longer need.":"Your progress is saved.");}
  return <Screen><ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <Stack.Screen options={{title:"Ticket plans"}}/>
    <Title>Your ticket plan</Title>
    <Body muted>Choose the US event, set your preferences and know what to do next.</Body>
    {loading&&<State kind="loading" message="Loading ticket plans…"/>}
    {error&&<State kind="error" message={error} onRetry={()=>void load(true).catch(()=>undefined)}/>}
    {notice&&<View accessibilityLiveRegion="polite"><Body>{notice}</Body></View>}
    {event&&!loading&&<Card>
      <Body muted>{plan?outcomeLabels[plan.outcome]:"Preview · not saved"}</Body>
      <Heading>{event.name}</Heading>
      <Body>{dateLabel(event.date)} · {[event.venue,event.city].filter(Boolean).join(", ")}</Body>
      <View style={s.next}><Body muted>Your next step</Body><Heading>{next?.title}</Heading><Body>{next?.body}</Body></View>
      <Body>Number of tickets</Body><Input accessibilityLabel="Number of tickets" keyboardType="number-pad" value={quantity} onChangeText={setQuantity} maxLength={2}/>
      <Body>Budget per ticket (USD, optional)</Body><Input accessibilityLabel="Budget per ticket in US dollars" keyboardType="decimal-pad" placeholder="No limit" value={budget} onChangeText={setBudget} maxLength={9}/>
      {criteria?.maximumPricePerTicket!=null&&<Body muted>Your total target: {new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(criteria.quantity*criteria.maximumPricePerTicket)} for {criteria.quantity} tickets. Check the final total including fees.</Body>}
      <Button label={plan?(dirty?"Save preferences":"Plan saved"):session?"Save my ticket plan":"Sign in to save this plan"} disabled={!criteria||busy||!data||(!plan&&!actionable)||Boolean(plan&&!dirty)} onPress={()=>void save()}/>
      {!session&&<Body muted>Preview your plan without an account. Signing in saves it across devices. Nothing is being monitored yet.</Body>}
      {focus&&<View style={s.next} accessibilityLabel="Sale-day guide">
        <Body muted>{focus.phase==="start-passed"?"Listed start has passed":"Next listed sale"}</Body>
        <Heading>{focus.window.label}</Heading>
        <Body>{windowLabel(focus.window.start,focus.window.timeZone)}{focus.startsIn?` · In ${focus.startsIn}`:""}</Body>
        <Body muted>{focus.window.kind==="presale"?"Restricted access may apply. Confirm registration and eligibility with the seller.":"Check the latest sale details and any restrictions with the seller."} A listed time does not establish availability.</Body>
        <Body>1. Confirm your seller account and any required access.</Body>
        <Body>2. Have your ticket quantity and budget ready; check the full price including fees.</Body>
        <Body>3. Follow the seller's queue and checkout instructions.</Body>
        {event.officialUrl&&<Button label="Check official seller" onPress={()=>void openOfficialTickets(event.officialUrl)}/>}
        {calendar&&<><Button label="Open sale calendar file" variant="secondary" onPress={()=>void Linking.openURL(config.apiUrl+calendar).catch(()=>Alert.alert("Couldn't open calendar file","Refresh your plan and try again."))}/><Body muted>Import the calendar file and set a reminder if you wish. It does not automatically update if the sale time changes.</Body></>}
      </View>}
      <Body muted>Source: Ticketmaster listing{event.checkedAt?` · Last catalog check ${new Date(event.checkedAt).toLocaleDateString()}`:" · Check time unavailable"}.</Body>
      {event.sourceStatus!=="reported"&&<Body>{event.sourceNotice??"Sale timing and availability are not confirmed."}</Body>}
      {event.guidePath&&/^\/(presales\/[a-z0-9-]+|ticket-plan\/bon-jovi)$/.test(event.guidePath)&&<Button variant="secondary" label="Registration and sale information" onPress={()=>void WebBrowser.openBrowserAsync("https://joincurva.com"+event.guidePath).catch(()=>undefined)}/>}
      {missionSourceCurrent(event,now)&&event.windows.filter(w=>Date.parse(w.start)>now).map(w=><View key={w.label+w.start} style={s.window}><Body>{w.label}</Body><Body>{windowLabel(w.start,w.timeZone)}</Body><Body muted>{w.kind==="presale"?"Confirm registration and eligibility with the official seller.":"Confirm time with the official seller."}</Body></View>)}
      <Button variant="secondary" label="Refresh listing" disabled={busy} onPress={()=>void load().catch(()=>undefined)}/>
      {!!plan&&session&&<>
        <Body>{plan.reminder==="on"?"Sale-time reminders enabled (delivery not confirmed)":plan.reminder==="not-watching"?"Sale-time reminders no longer needed":"Sale-time reminders not enabled"}</Body>
        {actionable&&plan.outcome!=="got_tickets"&&plan.reminder!=="on"&&missionSourceCurrent(event,now)&&event.windows.some(w=>Date.parse(w.start)>now)?<><Body muted>Reminders are for supported seller-listed sale windows. Confirm eligibility; some windows are restricted.</Body><Button variant="secondary" label="Enable sale-time reminders" disabled={busy} onPress={()=>void enableReminders()}/></>:null}
        {plan.reminder==="on"&&<Button label="Manage sale-time reminders" variant="secondary" onPress={()=>router.push("/(tabs)/presales")}/>}
        <Body>{alertLabel(plan.alert)}</Body>
        {plan.alertHealth&&<Body muted>{plan.alertHealth.state==="retrying"?"The latest provider check encountered a problem; monitoring may be delayed.":plan.alertHealth.state==="waiting"?"No successful provider check recorded yet.":"Provider check recorded."}{plan.alertHealth.lastSuccessfulCheck?` Last successful check: ${new Date(plan.alertHealth.lastSuccessfulCheck).toLocaleString()}.`:""}</Body>}
        <Body muted>Alerts watch supported official listing changes, not exact seat inventory or guaranteed prices.</Body>
        {actionable&&plan.alert==="none"&&plan.outcome!=="got_tickets"?<Button label="Enable email alert" disabled={busy||dirty||!event.officialUrl||/cancel|postpon/i.test(event.saleStatus??"")} onPress={()=>void enableAlert()}/>:plan.alert!=="none"?<Button label="Manage existing alert" variant="secondary" onPress={()=>router.push("/(tabs)/alerts")}/>:null}
        {plan.outcome!=="got_tickets"?<>
          <Button variant="secondary" label="I've registered" disabled={busy||plan.outcome==="registered"} onPress={()=>outcome("registered")}/>
          <Button variant="secondary" label="Still looking" disabled={busy||plan.outcome==="still_looking"} onPress={()=>outcome("still_looking")}/>
          <Button label="I got tickets" disabled={busy} onPress={()=>outcome("got_tickets")}/>
        </>:<Button label="Open My Shows" onPress={()=>plan.fanEventId?router.push({pathname:"/show/[id]",params:{id:plan.fanEventId}}):router.push("/(tabs)")}/>}
        <Button label="Remove plan" variant="danger" disabled={busy} onPress={()=>Alert.alert("Remove ticket plan?","Existing alerts and shows will not be changed.",[{text:"Cancel"},{text:"Remove",style:"destructive",onPress:()=>void mutate({action:"remove",eventId:event.id},"Plan removed. Existing alerts and shows were not changed.")}])}/>
      </>}
      {!focus&&event.officialUrl&&<Button label="Check official seller" variant="secondary" onPress={()=>void openOfficialTickets(event.officialUrl)}/>}
      <Button label="Share event plan" variant="secondary" onPress={()=>void shareWithFriend("ticket-mission",`${event.name} · ${dateLabel(event.date)}. Make your own ticket plan on Curva: https://joincurva.com${missionSharePath(event.id)}`)}/>
      {plan?.outcome!=="got_tickets"&&<TicketRecovery key={event.id} event={event} autoOpen={plan?.outcome==="still_looking"} busy={busy} now={now} validPreferences={!!criteria} onChoose={chooseRecovery}/>}
    </Card>}
    {!eventId&&session&&!!data?.plans.length&&<Card><Heading>Your ticket plans</Heading>{data.plans.map(p=><Pressable key={p.event.id} accessibilityRole="button" style={s.result} onPress={()=>openPlan(p.event.id)}><Body>{p.event.name}</Body><Body muted>{dateLabel(p.event.date)} · {p.event.city}</Body><Text style={s.link}>{missionNextStep(p.event,p.outcome).title} →</Text></Pressable>)}</Card>}
    <Card>
      <Heading>{event?"Find another event":"What tickets are you trying to get?"}</Heading>
      <Input accessibilityLabel="Artist, team or event" placeholder="Artist, team or event" value={query} onChangeText={v=>{setQuery(v);setEntityId(undefined);}} maxLength={80}/>
      <Input accessibilityLabel="City, optional" placeholder="City (optional)" value={city} onChangeText={setCity} maxLength={80}/>
      <Button label={searching?"Searching…":"Find my event"} disabled={query.trim().length<2||searching} onPress={()=>void search()}/>
      {searchError&&<Body>{searchError}</Body>}
      {choices&&<><Body>Choose the artist, team or city you meant.</Body>
        {choices.entities.map(o=><Button key={o.id} variant="secondary" label={o.name+(o.city?` · ${o.city}`:"")} onPress={()=>void search({entityId:o.id,name:o.name})}/>)}
        {choices.locations.map(o=><Button key={o.canonicalName} variant="secondary" label={o.canonicalName} onPress={()=>void search({location:o.canonicalName})}/>)}
        {!choices.entities.length&&!choices.locations.length&&<Body muted>Try a more specific name or city.</Body>}
      </>}
      {results&&(!results.length?<Body muted>No supported dates found. Try a more specific artist or city, or explore events in Discover.</Body>:results.slice(0,24).map(e=><Pressable key={e.id} accessibilityRole="button" onPress={()=>openPlan(e.id)} style={s.result}><Body>{e.name}</Body><Body muted>{dateLabel(e.date)} · {e.venue}, {e.city}</Body><Text style={s.link}>See ticket plan →</Text></Pressable>))}
    </Card>
    <Body muted>Your private preferences are not included in shared links. Curva does not sell tickets, register you, skip queues or guarantee tickets.</Body>
    <Button label="Go to Home" variant="secondary" onPress={()=>router.replace("/(tabs)")}/>
  </ScrollView></Screen>;
}
const s=StyleSheet.create({content:{padding:space.lg,gap:space.lg,paddingBottom:60},next:{backgroundColor:colors.canvas,padding:space.md,borderRadius:14,gap:space.sm},window:{borderTopWidth:1,borderColor:colors.border,paddingTop:space.sm},result:{borderTopWidth:1,borderColor:colors.border,paddingVertical:space.md,gap:4},link:{color:colors.cobalt,fontWeight:"700",fontSize:15}});
