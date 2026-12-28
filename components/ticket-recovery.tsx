import React,{useEffect,useRef,useState} from "react";
import {View,StyleSheet} from "react-native";
import {router} from "expo-router";
import {Body,Button,Heading} from "./ui";
import {request} from "../lib/api";
import {missionDisrupted,missionEventPassed,recoveryPath,MISSION_SOURCE_MAX_AGE,type MissionEvent,type MissionRecovery} from "../lib/ticket-mission-model";
import {colors,space} from "../lib/theme";

export function TicketRecovery({event,autoOpen,busy,now,validPreferences,onChoose}:{event:MissionEvent;autoOpen:boolean;busy:boolean;now:number;validPreferences:boolean;onChoose:(id:string)=>void}){
  const [open,setOpen]=useState(autoOpen),[loading,setLoading]=useState(false);
  const [result,setResult]=useState<MissionRecovery>(),[error,setError]=useState("");
  const generation=useRef(0);
  async function fetchMatches(){
    const path=recoveryPath(event.id);if(!path)return;
    const token=++generation.current;setLoading(true);setError("");setResult(undefined);
    try {
      const data=await request<MissionRecovery>(path);
      if(data.version!==1||data.eventId!==event.id||!Array.isArray(data.alternatives))throw new Error("Alternatives are temporarily unavailable.");
      if(token===generation.current)setResult(data);
    }catch(e){if(token===generation.current)setError(e instanceof Error?e.message:"Alternatives are temporarily unavailable.");}
    finally{if(token===generation.current)setLoading(false);}
  }
  useEffect(()=>{if(autoOpen){setOpen(true);void fetchMatches();}},[autoOpen]);
  useEffect(()=>()=>{generation.current++;},[]);
  const matches=result?.alternatives.filter(({event:e})=>!missionEventPassed(e,now)&&!missionDisrupted(e)&&Number.isFinite(Date.parse(e.checkedAt??""))&&Date.parse(e.checkedAt!)<=now&&now-Date.parse(e.checkedAt!)<=MISSION_SOURCE_MAX_AGE);
  return <View style={s.panel}>
    <Heading>Another chance to get in</Heading><Body muted>Keep this plan. Find other official dates without starting over.</Body>
    {!open?<Button variant="secondary" label="Find alternative dates" disabled={busy} onPress={()=>{setOpen(true);void fetchMatches();}}/>:<>
      <Button variant="secondary" label="Refresh alternative dates" disabled={loading||busy} onPress={()=>void fetchMatches()}/>
      {loading&&<Body muted>Checking recently observed official listings…</Body>}
      {error&&<Body>{error}</Body>}
      {result&&<View accessibilityLiveRegion="polite" style={s.results}>
        {matches?.length?<><Body muted>These listings share at least one official listed artist or team. Dates and lineups may differ. Ticket availability and price are not verified.</Body>
          {matches.map(({event:e,sameMarket})=><View key={e.id} style={s.item}>
            <Body>{e.name}</Body><Body muted>{new Date(e.date+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"})} · {[e.venue,e.city].filter(Boolean).join(", ")}</Body>
            <Body muted>{sameMarket?"Same city and state · ":""}Listing checked {new Date(e.checkedAt!).toLocaleDateString()}{e.sourceStatus==="provisional"?" · Sale timing provisional":""}</Body>
            <Button variant="secondary" label="Use my preferences for this date" disabled={busy||!validPreferences} onPress={()=>onChoose(e.id)}/>
          </View>)}
          {!validPreferences&&<Body muted>Enter a valid ticket quantity and budget to carry them forward.</Body>}
        </>:<Body>{result.status==="no-identity"?"Curva cannot confidently match other dates by official artist or team identity.":"No recently checked matching dates in Curva's catalog. There may be other listings at the seller."}</Body>}
      </View>}
      <Body muted>Each date is a separate plan. Alerts are not transferred or enabled automatically.</Body>
      <Button variant="secondary" label="Search all events" onPress={()=>router.push("/(tabs)/discover")}/>
    </>}
  </View>;
}
const s=StyleSheet.create({panel:{backgroundColor:colors.canvas,borderRadius:14,padding:space.md,gap:space.sm},results:{gap:space.md},item:{borderTopWidth:1,borderColor:colors.border,paddingTop:space.sm,gap:space.sm}});
