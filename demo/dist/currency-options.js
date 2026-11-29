export const currencies=Object.freeze([['USD','US Dollar'],['HTG','Haitian Gourde'],['CAD','Canadian Dollar'],['EUR','Euro'],['GBP','British Pound'],['DOP','Dominican Peso'],['XCD','East Caribbean Dollar']].map(Object.freeze));
export const currencyCodes=Object.freeze(currencies.map(([code])=>code));
export function currencyChoices(current=''){const list=currencies.map(([code,name])=>[code,code+' — '+name]);if(/^[A-Z]{3}$/.test(current)&&!currencyCodes.includes(current))list.push([current,current+' — Existing saved currency']);return list}
