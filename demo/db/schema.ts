import {sqliteTable,text,integer,primaryKey} from 'drizzle-orm/sqlite-core';
export const privateCases=sqliteTable('novatek_private_cases',{
 id:text('id').primaryKey(),owner:text('owner').notNull(),revision:integer('revision').notNull(),
 label:text('label').notNull(),objectKey:text('object_key').notNull(),size:integer('size').notNull(),
 updated:text('updated').notNull(),archived:integer('archived').notNull().default(0)
});
export const privateLocks=sqliteTable('novatek_private_locks',{
 owner:text('owner').primaryKey(),token:text('token').notNull().default(''),until:integer('until').notNull().default(0)
});

export const portalFiles=sqliteTable('novatek_portal_files',{id:text('id').primaryKey(),owner:text('owner').notNull(),portal:text('portal').notNull(),request:text('request').notNull().unique(),uploader:text('uploader').notNull(),label:text('label').notNull(),mime:text('mime').notNull(),size:integer('size').notNull(),objectKey:text('object_key').notNull(),hash:text('hash').notNull(),created:integer('created').notNull()});

export const liveSubscriptions=sqliteTable('novatek_subscriptions_live',{
 userId:text('user_id').primaryKey(),customerId:text('customer_id').unique(),subscriptionId:text('subscription_id').unique(),
 status:text('status').notNull().default('none'),plan:text('plan'),cycle:text('cycle'),periodEnd:integer('period_end').default(0),
 cancelAtEnd:integer('cancel_at_end').default(0),updated:integer('updated').default(0),lockToken:text('lock_token'),lockUntil:integer('lock_until').default(0)
});
export const liveCheckout=sqliteTable('novatek_checkout_sessions_live',{userId:text('user_id').primaryKey(),requestId:text('request_id').notNull(),plan:text('plan').notNull(),cycle:text('cycle').notNull(),url:text('url'),expires:integer('expires').notNull()});
export const liveCheckoutAttempts=sqliteTable('novatek_checkout_attempts_live',{userId:text('user_id').primaryKey(),count:integer('count').notNull().default(0)});
export const liveEvents=sqliteTable('novatek_stripe_events_live',{id:text('id').primaryKey(),type:text('type').notNull(),created:integer('created').notNull(),objectId:text('object_id').notNull()});
export const liveNotifications=sqliteTable('novatek_billing_notifications_live',{id:text('id').primaryKey(),userId:text('user_id').notNull(),kind:text('kind').notNull(),detail:text('detail').notNull(),created:text('created').notNull()});
export const liveBillingContacts=sqliteTable('novatek_billing_contacts_live',{userId:text('user_id').primaryKey(),email:text('email').notNull(),locale:text('locale').notNull()});
export const liveBillingEmailLinks=sqliteTable('novatek_billing_email_links_live',{notificationId:text('notification_id').notNull(),recipient:text('recipient').notNull(),deliveryId:text('delivery_id').notNull()},t=>[primaryKey({columns:[t.notificationId,t.recipient]})]);
export const ownerEmailLinks=sqliteTable('novatek_owner_email_links',{deliveryId:text('delivery_id').primaryKey(),created:integer('created').notNull()});
export const operationAlerts=sqliteTable('novatek_operation_alerts',{id:text('id').primaryKey(),severity:text('severity').notNull(),title:text('title').notNull(),detail:text('detail').notNull(),view:text('view').notNull(),firstSeen:integer('first_seen').notNull(),lastSeen:integer('last_seen').notNull(),resolved:integer('resolved')});
export const operationEvidence=sqliteTable('novatek_operation_evidence',{id:text('id').primaryKey(),checked:integer('checked').notNull(),detail:text('detail').notNull()});

export const subscriberEmailLinks=sqliteTable('novatek_subscriber_email_links',{deliveryId:text('delivery_id').primaryKey(),userId:text('user_id').notNull(),created:integer('created').notNull()});
export const merchantConnections=sqliteTable('novatek_merchant_connections',{owner:text('owner').primaryKey(),account:text('account').notNull().unique(),mode:text('mode').notNull(),business:text('business').notNull(),status:text('status').notNull(),created:integer('created').notNull(),checked:integer('checked').notNull()});
export const merchantOAuth=sqliteTable('novatek_merchant_oauth',{stateHash:text('state_hash').primaryKey(),owner:text('owner').notNull(),browserHash:text('browser_hash').notNull(),mode:text('mode').notNull(),created:integer('created').notNull(),expires:integer('expires').notNull(),used:integer('used').notNull().default(0),account:text('account'),business:text('business')});
