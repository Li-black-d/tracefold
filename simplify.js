/*
 (c) 2017, Vladimir Agafonkin
 Simplify.js, a high-performance JS polyline simplification library
 mourner.github.io/simplify-js
 TraceFold fork: iterative Ramer-Douglas-Peucker traversal
*/

(function () { 'use strict';

// square distance between 2 points
function getSqDist(p1, p2) {

    var dx = p1.x - p2.x,
        dy = p1.y - p2.y;

    return dx * dx + dy * dy;
}

// square distance from a point to a segment
function getSqSegDist(p, p1, p2, dx, dy, lengthSq) {

    var x = p1.x,
        y = p1.y;

    if (dx !== 0 || dy !== 0) {

        var t = ((p.x - x) * dx + (p.y - y) * dy) / lengthSq;

        if (t > 1) {
            x = p2.x;
            y = p2.y;

        } else if (t > 0) {
            x += dx * t;
            y += dy * t;
        }
    }

    dx = p.x - x;
    dy = p.y - y;

    return dx * dx + dy * dy;
}

// basic distance-based simplification
function simplifyRadialDist(points, sqTolerance) {

    var prevPoint = points[0],
        newPoints = [prevPoint],
        point;

    for (var i = 1, len = points.length; i < len; i++) {
        point = points[i];

        if (getSqDist(point, prevPoint) > sqTolerance) {
            newPoints.push(point);
            prevPoint = point;
        }
    }

    if (prevPoint !== point) newPoints.push(point);

    return newPoints;
}

// Strict comparison keeps the earliest point on ties. Only interior
// points can split a segment, so zero always means "no split".
function findSplit(points, first, last, sqTolerance) {
    var a = points[first],
        b = points[last],
        dx = b.x - a.x,
        dy = b.y - a.y,
        lengthSq = dx * dx + dy * dy,
        maxSqDist = sqTolerance,
        index = 0;

    for (var i = first + 1; i < last; i++) {
        var sqDist = getSqSegDist(points[i], a, b, dx, dy, lengthSq);

        if (sqDist > maxSqDist) {
            index = i;
            maxSqDist = sqDist;
        }
    }

    return index;
}

// Iterative Ramer-Douglas-Peucker. One bit per point lets us visit
// segments in either order and still emit the original objects in order.
function simplifyDouglasPeucker(points, sqTolerance) {
    var end = points.length - 1,
        first = 0,
        last = end,
        pending = [],
        Bytes = typeof Uint8Array === 'undefined' ? Array : Uint8Array,
        kept = new Bytes(Math.ceil(points.length / 8));

    while (true) {
        var split = findSplit(points, first, last, sqTolerance);
        if (!split) {
            if (!pending.length) break;
            last = pending.pop();
            first = pending.pop();
            continue;
        }

        kept[split >>> 3] |= 1 << (split & 7);

        // Skip empty interiors. Otherwise defer the larger side so each
        // push at least halves the active span, bounding depth by O(log n).
        if (split === first + 1) {
            first = split;
        } else if (split === last - 1) {
            last = split;
        } else if (split - first <= last - split) {
            pending.push(split, last);
            last = split;
        } else {
            pending.push(first, split);
            first = split;
        }
    }

    var simplified = [points[0]];
    for (var i = 1; i < end; i++) {
        if (kept[i >>> 3] & (1 << (i & 7))) simplified.push(points[i]);
    }
    simplified.push(points[end]);

    return simplified;
}

// The optional radial pass discards nearby samples before simplification.
function simplify(points, tolerance, highestQuality) {

    if (points.length <= 2) return points;

    var sqTolerance = tolerance !== undefined ? tolerance * tolerance : 1;

    points = highestQuality ? points : simplifyRadialDist(points, sqTolerance);
    points = simplifyDouglasPeucker(points, sqTolerance);

    return points;
}

// export as AMD module / Node module / browser or worker variable
if (typeof define === 'function' && define.amd) define(function() { return simplify; });
else if (typeof module !== 'undefined') {
    module.exports = simplify;
    module.exports.default = simplify;
} else if (typeof self !== 'undefined') self.simplify = simplify;
else window.simplify = simplify;

})();
