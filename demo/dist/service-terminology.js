// Presentation only: retain legacy industry IDs and registered business names.
export function serviceTerminology(value, language='en') {
  const labels={en:'Non-Lawyer Immigration Services',fr:'Services d’immigration non juridiques',ht:'Sèvis imigrasyon pou moun ki pa avoka',es:'Servicios de inmigración no jurídicos'};
  const label=labels[language]||labels.en;
  return String(value??'').replace(/(?:Non[- ]Lawyer Immigration Services|Immigration Services|Services d[’']immigration(?: non juridiques)?|Sèvis imigrasyon(?: pou moun ki pa avoka)?|Servicios de inmigración(?: no jurídicos)?)/gi,(match,offset,text)=>{
    // A company name is not an industry label; never rename the legal entity.
    if(/(?:Best\s*|Citizenship and\s*)$/i.test(text.slice(0,offset)))return match;
    return label;
  });
}
