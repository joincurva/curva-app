import * as SecureStore from "expo-secure-store";
import { clearReminderReturn } from "./reminder-return";
import { clearTicketPlanReturn } from "./ticket-plan-return";
import { missionCriteria, validMissionId } from "./ticket-mission-model";
const KEY = "curva.missionReturn.v1";
type Intent = { eventId:string;quantity:string;budget:string;savedAt:number;recovery?:boolean };
export async function rememberMissionReturn(eventId:string,quantity:string,budget:string,recovery=false) {
  if(!validMissionId(eventId)||!missionCriteria(quantity,budget)) throw new Error("Choose valid ticket preferences.");
  await clearReminderReturn(); await clearTicketPlanReturn();
  await SecureStore.setItemAsync(KEY,JSON.stringify({eventId,quantity,budget,savedAt:Date.now(),recovery}),{keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY});
}
export async function clearMissionReturn(){await SecureStore.deleteItemAsync(KEY).catch(()=>undefined);}
export async function takeMissionReturn(){
  const raw=await SecureStore.getItemAsync(KEY).catch(()=>null);
  await clearMissionReturn();
  try {
    const i=JSON.parse(raw??"null") as Intent|null, now=Date.now();
    if(i&&validMissionId(i.eventId)&&typeof i.quantity==="string"&&typeof i.budget==="string"&&missionCriteria(i.quantity,i.budget)&&Number.isFinite(i.savedAt)&&i.savedAt<=now&&now-i.savedAt<=30*60000) return {eventId:i.eventId,quantity:i.quantity,budget:i.budget,...(i.recovery===true?{recovery:"1"}:{})};
  }catch{}
  return undefined;
}
