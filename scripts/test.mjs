import {startVitest} from 'vitest/node';
const context=await startVitest('test',[],{config:false,run:true,maxWorkers:2},{test:{include:['tests/**/*.test.ts'],environment:'node'}});
await context?.close();
