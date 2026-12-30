'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const simplify = require('..');

test('retains the first of two equal maxima and drops points at the tolerance', () => {
    const line = [0, 1, 1, 0].map((y, x) => ({x, y}));
    assert.deepEqual(simplify(line, 0.75, true), [line[0], line[1], line[3]]);
    assert.deepEqual(simplify(line, 1, true), [line[0], line[3]]);
});

test('preserves duplicate endpoint references even after radial filtering', () => {
    const a = {x: 5, y: 2};
    const b = {x: 5, y: 2};
    for (const end of [a, b]) {
        const result = simplify([a, b, end]);
        assert.equal(result.length, 2);
        assert.equal(result[0], a);
        assert.equal(result[1], end);
    }
});

test('finishes deferred segments after a three-point segment splits', () => {
    const line = [0, 1, -5, 2, 0, 1, 0].map((y, x) => ({x, y}));
    for (const input of [line, line.slice().reverse()]) {
        assert.deepEqual(simplify(input, 0, true), input);
    }
});

test('keeps the original point objects across byte boundaries and uneven splits', () => {
    const line = Object.freeze(Array.from({length: 74}, (_, x) =>
        Object.freeze({x, y: x % 2, label: String(x)})));
    for (const quality of [false, true]) {
        const result = simplify(line, 0, quality);
        assert.equal(result.length, line.length);
        result.forEach((point, i) => assert.equal(point, line[i]));
    }
});

test('exports the same API for CommonJS, AMD, browser and worker', () => {
    assert.equal(simplify.default, simplify);
    const source = fs.readFileSync(require.resolve('..'), 'utf8');
    let amd;
    const define = factory => { amd = factory(); };
    define.amd = true;
    const self = {};
    const window = {};
    for (const context of [{define}, {self}, {window, Uint8Array: undefined}]) {
        vm.runInNewContext(source, context);
    }
    const line = [0, 1, 0, 0].map((y, x) => ({x, y}));
    for (const fn of [amd, self.simplify, window.simplify]) {
        assert.deepEqual(Array.from(fn(line, 0.5, true)), [line[0], line[1], line[3]]);
    }
});

test('handles a 20,000-point zigzag without consuming the JS call stack', () => {
    const line = Array.from({length: 20000}, (_, x) => ({x, y: x % 2}));
    for (const quality of [false, true]) {
        const result = simplify(line, 0.5, quality);
        assert.equal(result.length, line.length);
        result.forEach((point, i) => assert.equal(point, line[i]));
    }
});
