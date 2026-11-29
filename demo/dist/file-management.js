// Shared controls for retained documents and temporary import sources.
function nvRenameFile(current,original,onSave,max=160){modal('Rename file',field('New file name','fileName',current,'text',`required maxlength="${max}"`)+`<p>${esc(t('Renaming keeps the file contents and existing links. The file on your device is unchanged.'))}</p>`,async f=>{try{const name=FileNames.renamedFileName(f.get('fileName'),original,max);await onSave(name);close()}catch(e){toast(t(e.message))}},'Rename file')}
const nvLocalFiles=new Map();
const nvTemporaryIds=['customer-file','customer-camera','catalog-file','catalog-photo','contact-import-file','vendor-csv','bank-csv-file','recovery-file'];
function nvLocalFileSummary(id){const file=nvLocalFiles.get(id);return file?`<section class="callout" data-local-file-panel="${id}"><strong>${esc(file.name)}</strong><p>${esc(t('Temporary source only. The original is not stored as a document. Removing it does not delete records already imported.'))}</p><button type="button" data-local-rename="${id}">${esc(t('Rename file'))}</button><button type="button" data-local-remove="${id}">${esc(t('Remove selected file'))}</button></section>`:''}
document.addEventListener('change',e=>{const input=e.target;if(!nvTemporaryIds.includes(input.id)||!input.files?.[0])return;nvLocalFiles.set(input.id,input.files[0]);document.querySelector(`[data-local-file-panel="${input.id}"]`)?.remove();input.closest('label')?.insertAdjacentHTML('afterend',nvLocalFileSummary(input.id));},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-local-rename],[data-local-remove]');if(!b)return;const id=b.dataset.localRename||b.dataset.localRemove,file=nvLocalFiles.get(id);if(!file)return;
 if(b.dataset.localRename){const value=prompt(t('New file name'),file.name);if(value===null)return;try{const name=FileNames.renamedFileName(value,file.name),replacement=new File([file],name,{type:file.type,lastModified:file.lastModified});nvLocalFiles.set(id,replacement);const input=document.getElementById(id);if(input){const transfer=new DataTransfer();transfer.items.add(replacement);input.files=transfer.files}if(id.startsWith('customer-')&&captureSession?.file){captureSession.file=replacement;const title=document.querySelector('#capture-file-info strong');if(title)title.textContent=name}const panel=b.closest('[data-local-file-panel]');panel.querySelector('strong').textContent=name}catch(err){toast(t(err.message))}return}
 nvLocalFiles.delete(id);const input=document.getElementById(id);if(input)input.value='';
 if(id.startsWith('customer-')){const draft=captureSession?.draft||{};captureCustomer(draft)}
 else if(id.startsWith('catalog-')){if(catalogReadSession){catalogReadSession.cancelled=true;catalogReadSession.worker?.terminate().catch(()=>{});catalogReadSession=null}catalogImport()}
 else if(id==='contact-import-file')importContactsForm();
 else if(id==='vendor-csv'){vendorImportRows=[];vendorImport()}
 else if(id==='bank-csv-file'){const csv=document.querySelector('[name=csv]');if(csv)csv.value=''}
 else if(id==='recovery-file'){const result=document.getElementById('recovery-result');if(result)result.textContent=''}
 b.closest('[data-local-file-panel]')?.remove();
});
