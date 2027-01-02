import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareDrawing} from '../docs/art.js';
test('new ovals become regular saved marks and preserve available colours',()=>{
 const [m]=prepareDrawing([{t:'ellipse',x:50,y:50,rx:20,ry:10,w:2,c:99}],12,2);
 assert.equal(m.t,'line');assert.equal(m.c,1);assert.deepEqual(m.p[0],m.p.at(-1));assert.ok(m.p.length>20);
});
test('claw scratches cannot create filled paint marks; malformed ovals are ignored',()=>{
 const m=prepareDrawing([{t:'ellipse',x:50,y:50,rx:10,ry:10,fill:true},{t:'ellipse',x:50,y:50,rx:-1,ry:20}],12,1,true);
 assert.equal(m.length,1);assert.equal(m[0].t,'line');
});
test('new oversized compositions fit within the drawing surface; in-bounds marks stay where drawn',()=>{
 const original={t:'line',p:[[20,20],[40,40]],w:2,c:0};
 assert.deepEqual(prepareDrawing([original]),[original]);
 const m=prepareDrawing([{t:'line',p:[[0,0],[100,100]],w:8,c:0},{t:'dot',x:100,y:100,r:5,c:0}]);
 assert.ok(m[0].p[0][0]>5&&m[0].p[1][0]<95);assert.ok(m[1].x+m[1].r<95);
});
