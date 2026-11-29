from pathlib import Path
p=Path('dist/messages.js');s=p.read_text();s=s.replace("let messageDraftLanguage='en';","let messageDraftLanguage='en',lastGeneratedMessage=null;")
s=s.replace("messageContext=context;messageDraftId=", "lastGeneratedMessage=null;messageContext=context;messageDraftId=")
s=s.replace("$('#modal input[name=messageSubject]').value='';return}","$('#modal input[name=messageSubject]').value='';lastGeneratedMessage={body:$('#message-body').value,subject:''};return}")
s=s.replace("(messageContext.id?' · '+messageContext.id:'');}","(messageContext.id?' · '+messageContext.id:'');lastGeneratedMessage={body:$('#message-body').value,subject:$('#modal input[name=messageSubject]').value};}")
s=s.replace("const previous=businessMessageSignature();messageDraftLanguage=e.target.value;$('#message-body').value=signedMessage($('#message-body').value,previous);toast(","const previous=businessMessageSignature(),generated=lastGeneratedMessage&&$('#message-body').value===lastGeneratedMessage.body&&$('#modal input[name=messageSubject]').value===lastGeneratedMessage.subject;messageDraftLanguage=e.target.value;if(generated){personalizeMessage();return}$('#message-body').value=signedMessage($('#message-body').value,previous);toast(")
p.write_text(s)
p=Path('dist/landing/contact.js');s=p.read_text().replace("next=prompts[reason.value]||''", "next=window.nvTranslate?.(prompts[reason.value]||'',window.nvUiLanguage)||prompts[reason.value]||''").replace("subject.value=next?reason.value:''", "subject.value=next?(window.nvTranslate?.(reason.value,window.nvUiLanguage)||reason.value):''").replace("lastSubject=next?reason.value:''", "lastSubject=subject.value")
p.write_text(s)
