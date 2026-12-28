import type {PresaleWindow,PerformerDate} from "./types";
/** Dated known conflict; safe on a cached sale or older backend. Do not infer home timing. */
export const interMiamiNotice={slug:"inter-miami-cf",sourceUrl:"https://www.intermiamicf.com/tickets/single",checkedLabel:"December 27, 2026",description:"The official club page listed 2027 home single-match sale timing as TBA on December 27. Check the club and seller for current eligibility and timing; away matches have separate details."};
export function provisionalHomeSale(date:{name:string;venue:string;provisionalSale?:boolean}){
  return date.provisionalSale===true||(/\b(?:nu stadium|miami freedom park)\b/i.test(date.venue)&&/\binter miami\b/i.test(date.name));
}
export function safeNativeSales(sales:readonly PresaleWindow[]){
  return sales.flatMap(sale=>{
    if(!Array.isArray(sale.dates))return [];
    const dates=sale.dates.filter(date=>!provisionalHomeSale(date));
    return dates.length?[{...sale,dates}]:[];
  });
}
export function annotateNativeDates(dates:readonly PerformerDate[]){return dates.map(d=>({...d,provisionalSale:provisionalHomeSale(d)||undefined}));}
