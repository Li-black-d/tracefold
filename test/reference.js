'use strict';

// Load the unmodified release from this fork's history. The SHA is fixed:
// comparisons should never change silently when upstream moves on.
const {execFileSync} = require('node:child_process');
const {compileFunction} = require('node:vm');
const revision = '0777f8ac6f81b15239a4dc80b6d83f956b1b7110';
const source = execFileSync('git', ['show', revision + ':simplify.js'], {
    cwd: __dirname, encoding: 'utf8'
});
const original = {};
compileFunction(source, ['module'], {filename: 'upstream/simplify.js'})(original);
module.exports = original.exports;
