import React,{useCallback,useState} from "react";
import { Pressable, StyleSheet,Text } from "react-native";
import { router,useFocusEffect } from "expo-router";
import { Body,Button,Card,Heading } from "./ui";
import { request } from "../lib/api";
import { useSession } from "../lib/session";
import { missionNextStep,priorityMission,outcomeLabels,type MissionResponse,type TicketMission } from "../lib/ticket-mission-model";
import { useNow } from "../lib/time";
import { colors,space } from "../lib/theme";

export function TicketMissionHome(){
  const {session}=useSession();
  const [loaded,setLoaded]=useState<{owner:string;plans:TicketMission[]}>();
  useFocusEffect(useCallback(()=>{
    let active=true;
    if(session)void request<MissionResponse>("/api/ticket-plans",{},session.token).then(r=>{if(active&&r.version===1&&Array.isArray(r.plans))setLoaded({owner:session.user.id,plans:r.plans});}).catch(()=>{if(active)setLoaded(undefined);});
    return()=>{active=false;};
  },[session]));
  const plans=session&&loaded?.owner===session.user.id?loaded.plans:[];
  const now=useNow();
  const next=priorityMission(plans,now);
  return <Card>
    <Heading>{next?"Your ticket plan":"What tickets are you trying to get?"}</Heading>
    {next?<Pressable accessibilityRole="button" onPress={()=>router.push({pathname:"/ticket-missions",params:{eventId:next.event.id}})} style={s.action}>
      <Body>{next.event.name}</Body><Body muted>{next.event.city} · {outcomeLabels[next.outcome]}</Body>
      <Text style={s.link}>{missionNextStep(next.event,next.outcome,now).title} →</Text>
    </Pressable>:<Body muted>Choose the show or game you want. Get a personal plan before signing in.</Body>}
    <Button label={next?"All ticket plans":"Make my ticket plan"} onPress={()=>router.push("/ticket-missions")}/>
  </Card>;
}
const s=StyleSheet.create({action:{gap:space.xs,paddingVertical:space.sm},link:{color:colors.cobalt,fontWeight:"700",fontSize:16}});
