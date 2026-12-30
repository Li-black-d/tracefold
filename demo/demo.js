'use strict';

const byId = id => document.getElementById(id);
const slider = byId('tolerance');
const quality = byId('quality');
const buttons = document.querySelectorAll('[data-route]');
const svg = name => document.createElementNS('http://www.w3.org/2000/svg', name);

// The contour lines are a backdrop. All distances use the SVG's coordinate space.
function drawTerrain() {
    for (const [cx, cy, rx, ry, angle] of [
        [86, 84, 260, 195, -28], [480, -40, 182, 146, 17],
        [746, 485, 334, 217, -19], [214, 594, 164, 130, 7]
    ]) {
        const group = svg('g');
        group.setAttribute('transform', 'translate(' + cx + ' ' + cy + ') rotate(' + angle + ')');
        for (let level = 18; level > 0; level--) {
            const path = svg('polygon');
            const contour = [];
            for (let i = 0; i < 160; i++) {
                const t = 2 * Math.PI * i / 160;
                const r = level / 18 * (1 + 0.1 * Math.sin(3*t + cx) +
                    0.08 * Math.cos(5*t + level/12) + 0.022 * Math.sin(11*t + level/8));
                contour.push([rx*r*Math.cos(t), ry*r*Math.sin(t)]);
            }
            path.setAttribute('points', contour.join(' '));
            path.setAttribute('fill', '#739d74');
            path.setAttribute('fill-opacity', '0.024');
            path.setAttribute('stroke', '#82aa82');
            path.setAttribute('stroke-opacity', level % 4 ? '0.27' : '0.48');
            group.append(path);
        }
        byId('terrain').append(group);
    }
}

// Reproducible synthetic tracks with a little positional noise.
const routes = [
    ['M75 424 C94 330 192 414 211 319 S310 192 350 216 S312 359 414 340 S493 147 580 134 S612 258 696 210 S716 119 768 100', 1024],
    ['M68 368 L130 245 175 293 263 120 320 251 364 219 422 332 487 191 520 237 599 110 656 259 695 218 767 347', 768],
    ['M74 159 C227 100 103 243 228 217 S223 362 300 315 S381 430 501 392 Q553 352 532 277 T616 217 Q690 250 684 177 T772 154', 512]
];

function makeTrack([d, count]) {
    const path = svg('path');
    path.setAttribute('d', d);
    const length = path.getTotalLength();
    return Array.from({length: count}, (_, i) => {
        const p = path.getPointAtLength(i * length / (count - 1));
        const x = p.x + 5 * Math.sin(i * 0.17) + 2 * Math.cos(i * 1.75);
        const y = p.y + 5 * Math.sin(i * 0.26) + 2 * Math.sin(i * 1.32);
        return {x: +x.toFixed(2), y: +y.toFixed(2)};
    });
}

const serialize = points => points.map(p => [p.x, p.y]).join(' ');
let input, result;

function render() {
    const tolerance = Number(slider.value);
    result = simplify(input, tolerance, quality.checked);
    byId('before').textContent = input.length.toLocaleString('en-US');
    byId('after').textContent = result.length.toLocaleString('en-US');
    byId('value').value = tolerance.toFixed(1);
    byId('reduction').textContent = (100 * (1 - result.length / input.length)).toFixed(1) + '%';
    byId('result').setAttribute('points', serialize(result));
    const nodes = byId('nodes');
    nodes.replaceChildren();
    if (result.length > 100) return; // Keep dense paths legible.
    for (const p of result.slice(1, -1)) {
        const dot = svg('circle');
        dot.setAttribute('cx', p.x);
        dot.setAttribute('cy', p.y);
        dot.setAttribute('r', 4.5);
        nodes.append(dot);
    }
}

function selectRoute(index) {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
    input = makeTrack(routes[index]);
    byId('original').setAttribute('points', serialize(input));
    for (const [id, p] of [['start', input[0]], ['end', input.at(-1)]]) {
        byId(id).setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')');
    }
    render();
}

function updateLayers() {
    byId('original').style.display = byId('show-original').checked ? '' : 'none';
    for (const id of ['result', 'nodes']) {
        byId(id).style.display = byId('show-result').checked ? '' : 'none';
    }
}

function reset() {
    slider.value = slider.defaultValue;
    quality.checked = false;
    byId('show-original').checked = byId('show-result').checked = true;
    updateLayers();
    selectRoute(0);
}

buttons.forEach(button => button.onclick = () => selectRoute(Number(button.dataset.route)));
slider.oninput = quality.onchange = render;
byId('show-original').onchange = byId('show-result').onchange = updateLayers;
byId('reset').onclick = reset;
byId('language').onclick = () => {
    const english = document.documentElement.lang !== 'en';
    document.documentElement.lang = english ? 'en' : 'zh-CN';
    document.title = english ? 'TraceFold · Polyline simplification' : 'TraceFold · 轨迹简化';
    for (const el of document.querySelectorAll('[data-en]')) {
        if (!el.dataset.zh) el.dataset.zh = el.textContent;
        el.textContent = english ? el.dataset.en : el.dataset.zh;
    }
};
byId('download').onclick = () => {
    const link = document.createElement('a');
    const json = new Blob([JSON.stringify(result, null, 2)], {type: 'application/json'});
    link.href = URL.createObjectURL(json);
    link.download = 'tracefold-' + result.length + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};

drawTerrain();
reset();
