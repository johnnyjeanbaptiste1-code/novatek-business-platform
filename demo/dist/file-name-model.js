export function renamedFileName(name, original='',max=160){
 const value=String(name??'').trim();if(!value||value.length>max||/[\x00-\x1f\x7f\\/]/.test(value)||/^\.+$/.test(value))throw Error('Enter a valid file name.');
 const ext=String(original).match(/\.(pdf|png|jpe?g|webp|txt|csv|vcf|json)$/i)?.[0]||'';
 const result=ext&&!value.toLowerCase().endsWith(ext.toLowerCase())?value+ext:value;
 if(result.length>max)throw Error('Enter a shorter file name.');return result;
}
