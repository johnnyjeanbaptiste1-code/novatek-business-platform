import test from 'node:test';import assert from 'node:assert/strict';
import {resolvePackage,packages} from '../dist/menu-packages.js';
import {publicOfferingById,publicIndustries,publicCategories} from '../dist/demo-offerings.js';
import {industries,categoryChoices} from '../dist/industry-config.js';
test('Multi-Services Company is selectable publicly and in business settings',()=>{
 assert.equal(publicOfferingById('multi-services').industry,'Multi-Services Company');
 assert.ok(publicIndustries().includes('Multi-Services Company'));assert.ok(industries.includes('Multi-Services Company'));
 assert.deepEqual(publicCategories('Multi-Services Company'),['Multi-Services Company']);assert.ok(categoryChoices('Multi-Services Company').length);
});
test('Multi-Services Company includes every owner route across other packages',()=>{
 const multi=resolvePackage('Multi-Services Company',{category:'Multi-Services Company'},'Owner');
 for(const industry of Object.keys(packages))for(const route of resolvePackage(industry,{},'Owner').routes)assert.ok(multi.routes.includes(route),industry+': '+route);
 for(const route of ['Cases','Immigration forms','Tax returns','Formation projects','NovaTek POS','Inventory','Customer portal','HR & People'])assert.ok(multi.routes.includes(route));
});
test('Combined package preserves staff and viewer route restrictions',()=>{
 const staff=resolvePackage('Multi-Services Company',{},'Staff'),viewer=resolvePackage('Multi-Services Company',{},'Viewer');
 assert.ok(!staff.routes.includes('Billing'));assert.ok(!staff.routes.includes('Accounting'));assert.ok(!viewer.routes.includes('Scan product'));assert.ok(viewer.routes.includes('CRM'));
});
