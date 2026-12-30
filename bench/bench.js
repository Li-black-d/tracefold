'use strict';

const {performance} = require('node:perf_hooks');
const assert = require('node:assert/strict');
const upstream = require('../test/reference');
const simplify = require('..');
const fixture = require('../test/fixtures/1k.json');

const repeats = 100;
function sample(fn, hq) {
    const start = performance.now();
    for (let i = 0; i < repeats; i++) fn(fixture, 1, hq);
    return (performance.now() - start) * 1000 / repeats;
}

console.log(process.version, process.platform, process.arch);
console.log(fixture.length + ' points, tolerance 1, median microseconds per call (9 batches of 100)');
for (const hq of [false, true]) {
    const runs = [
        {label: 'Simplify.js', fn: upstream, samples: []},
        {label: 'TraceFold', fn: simplify, samples: []}
    ];
    for (const run of runs) sample(run.fn, hq); // warm up
    for (let i = 0; i < 9; i++) {
        for (const run of runs) run.samples.push(sample(run.fn, hq));
        runs.reverse();
    }
    for (const run of runs.reverse()) {
        const median = run.samples.sort((a, b) => a - b)[4];
        console.log(hq ? 'HQ  ' : 'fast', run.label, median.toFixed(1));
    }
}

if (process.argv.includes('--stress')) {
    const line = Array.from({length: 20000}, (_, x) => ({x, y: x % 2}));
    console.log('20,000-point zigzag, tolerance 0.5');
    for (const hq of [false, true]) {
        for (const [name, fn] of [['Simplify.js', upstream], ['TraceFold', simplify]]) {
            const label = (hq ? 'HQ   ' : 'fast ') + name;
            try {
                const result = fn(line, 0.5, hq);
                assert.equal(result.length, line.length);
                result.forEach((point, i) => assert.equal(point, line[i]));
                console.log(label, 'retained every point in order');
            } catch (error) {
                if (fn !== upstream || !(error instanceof RangeError)) throw error;
                console.log(label, error.toString());
            }
        }
    }
}
