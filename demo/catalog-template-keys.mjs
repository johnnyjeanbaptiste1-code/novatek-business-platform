import {readFileSync,writeFileSync} from 'node:fs';import vm from 'node:vm';
const context=vm.createContext({});vm.runInContext(readFileSync('dist/industry-library.js','utf8').split("let catalogIndustry=")[0],context);
writeFileSync('worker/catalog-template-keys.json',JSON.stringify(vm.runInContext('industryLibrary.map(x=>x.key)',context))+'\n');
