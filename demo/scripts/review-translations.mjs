import {appendFileSync} from 'node:fs';
appendFileSync('localization/ui.tsv',`\nTake action|Passer à l’action|Pran aksyon|Actuar
Client documents|Documents du client|Dokiman kliyan an|Documentos del cliente
Take action saves this task and opens the selected workspace. It does not send a message or collect payment.|Passer à l’action enregistre cette tâche et ouvre l’espace sélectionné. Aucun message ni paiement n’est envoyé.|Pran aksyon anrejistre travay sa a epi ouvri espas ou chwazi a. Li pa voye mesaj ni kolekte peman.|Actuar guarda esta tarea y abre el espacio seleccionado. No envía mensajes ni cobra pagos.
Choose an action to continue.|Choisissez une action pour continuer.|Chwazi yon aksyon pou kontinye.|Elige una acción para continuar.
Linked record no longer available.|L’enregistrement lié n’est plus disponible.|Dosye ki lye a pa disponib ankò.|El registro vinculado ya no está disponible.\n`.trimStart());
