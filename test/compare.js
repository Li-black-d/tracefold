'use strict';

const assert = require('node:assert/strict');
const upstream = require('./reference');
const simplify = require('..');
const fixture = require('./fixtures/1k.json');

// Deterministic short walks include steps, closures, duplicates by value
// and by reference, and runs of collinear samples.
let state = 0x57ace;
function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 0x100000000;
}

function walk(id) {
    const points = [];
    const scale = [0.001, 1, 1e5][id % 3];
    const n = Math.floor(random() * 220);
    let x = 0, y = 0;
    for (let i = 0; i < n; i++) {
        const r = random();
        if (i && r < 0.1) {
            points.push(points[i - 1]);
            continue;
        }
        if (r > 0.25) {
            x += id % 2 ? 1 : Math.floor(random() * 13) - 6;
            y += Math.floor(random() * 13) - 6;
        }
        points.push({x: x * scale, y: y * scale, i});
    }
    if (n > 2 && id % 5 === 0) points[n - 1] = points[0];
    return points;
}

let comparisons = 0;
function compare(points, id) {
    points.forEach(Object.freeze);
    Object.freeze(points);
    for (const tolerance of [undefined, 0, 0.001, 0.5, 1, 5, -2, 1e5]) {
        for (const hq of [false, true]) {
            const expected = upstream(points, tolerance, hq);
            const actual = simplify(points, tolerance, hq);
            const label = 'input ' + id + ', tolerance ' + tolerance + ', high quality ' + hq;
            assert.equal(actual.length, expected.length, label);
            assert.equal(actual === points, expected === points, label);
            for (let i = 0; i < expected.length; i++) {
                if (actual[i] !== expected[i]) assert.fail(label + ', point ' + i);
            }
            comparisons++;
        }
    }
}

compare(fixture, '1k.json');
for (let i = 0; i < 1000; i++) compare(walk(i), i);
console.log(comparisons.toLocaleString('en-US') + ' comparisons matched upstream (length, order, identity).');
