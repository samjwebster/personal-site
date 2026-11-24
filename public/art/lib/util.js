// Shared helpers for all p5 sketches (global mode).
// Merged from the per-collection util.js copies of the old site; newest (genuary26)
// versions win, older variants that behave differently are kept under their own names.

function granulate(amount, blur=0, rSeed=false) {
    push();
    if(rSeed) randomSeed(rSeed);

    loadPixels();
    const d = pixelDensity();
    const pixelsCount = 4 * (width * d) * (height * d);
    for (let i = 0; i < pixelsCount; i += 4) {
        const grainAmount = random(-amount, amount);
        pixels[i] = pixels[i] + grainAmount;     // R
        pixels[i+1] = pixels[i+1] + grainAmount; // G
        pixels[i+2] = pixels[i+2] + grainAmount; // B
        pixels[i+3] = pixels[i+3] + grainAmount; // A
    }
    updatePixels();
    if(blur) filter(BLUR, blur);
    pop();
}

function granulateColor(amount, blur=0) {
    loadPixels();
    const d = pixelDensity();
    const pixelsCount = 4 * (width * d) * (height * d);
    for (let i = 0; i < pixelsCount; i += 4) {
        // const grainAmount = random(-amount, amount);
        pixels[i] = pixels[i] + random(-amount, amount);     // R
        pixels[i+1] = pixels[i+1] + random(-amount, amount); // G
        pixels[i+2] = pixels[i+2] + random(-amount, amount); // B
        pixels[i+3] = pixels[i+3] + random(-amount, amount); // A
    }
    updatePixels();
    if(blur) filter(BLUR, blur);
}

function shuffleArray(array) {
    for (var i = array.length - 1; i > 0; i--) {
        var j = floor(random() * (i + 1));
        var temp = array[i];
        array[i] = array[j];
        array[j] = temp;
    }
    return array;
}

function linearGradient(sX, sY, eX, eY, colorS, colorE, returnGradient = false) {
    let gradient = drawingContext.createLinearGradient(
         sX, sY, eX, eY
    );
    gradient.addColorStop(0, colorS);
    gradient.addColorStop(1, colorE);
    if(returnGradient) return gradient;
    else drawingContext.fillStyle = gradient;
}

function radialGradient(sX, sY, sR, eX, eY, eR, colorS, colorE){
    let gradient = drawingContext.createRadialGradient(
        sX, sY, sR, eX, eY, eR
    );
    gradient.addColorStop(0, colorS);
    gradient.addColorStop(1, colorE);
    drawingContext.fillStyle = gradient;
}

// Accepts [x, y], [x, y, z] arrays or p5.Vectors; returns the same kind as p1
function lerpPos(p1, p2, t) {
    if(p1 instanceof p5.Vector) return p5.Vector.lerp(p1, p2, t);
    let x = lerp(p1[0], p2[0], t);
    let y = lerp(p1[1], p2[1], t);
    if(p1.length > 2) return [x, y, lerp(p1[2], p2[2], t)];
    return [x, y];
}

function wobbleColRGB(col, max = 0.1) {
    let rCol = color(round(random(255)), round(random(255)), round(random(255)));
    return lerpColor(col, rCol, random(0.01, max));
}

function wobbleCol(col, max = 0.1) {
    push();
    colorMode(HSB);
    let h = hue(col);
    let s = saturation(col);
    let b = brightness(col);

    let newCol = color(h, s + random(-max, max)*100, b + random(-max, max)*100);
    pop();
    return newCol;
}

function nPoint(point, strength=1, nScale=0.02) {
    let a = lerp(0, 2*PI, noise(point[0]*nScale, point[1]*nScale));
    return [
        point[0] + cos(a)*strength,
        point[1] + sin(a)*strength
    ]
}

function rPoint(point, strength = 1) {
    let a = random(0, 2*PI);
    let x = point[0] + cos(a)*random(strength);
    let y = point[1] + sin(a)*random(strength);
    return [x, y];
}

function rPos(p, r) {
    let a = random(0, 2*PI);
    return [
        p[0] + cos(a)*r,
        p[1] + sin(a)*r
    ];
}


function n(pt) {
    if(pt.length > 0 && pt.length <= 3) return noise(...pt);
    return null;
}

function randomProperty(obj) {
    var keys = Object.keys(obj);
    return obj[keys[keys.length*random()<<0]];
};

function keyPressed() {
    if(keyCode == 83) {
        saveCanvas();
    }
}

function lerpVec(v1, v2, t) {
    return createVector(lerp(v1.x, v2.x, t), lerp(v1.y, v2.y, t));
}

function lerpBez(p1, a1, a2, p2, t) {
    let x = bezierPoint(p1[0], a1[0], a2[0], p2[0], t);
    let y = bezierPoint(p1[1], a1[1], a2[1], p2[1], t);
    return [x, y];
}

function gradFill(start, end, start_col, end_col){
    let gradient = drawingContext.createLinearGradient(
      ...start, ...end
    );
    gradient.addColorStop(0, start_col);
    gradient.addColorStop(1, end_col);
    drawingContext.fillStyle = gradient;
}

function linearStroke(start, end, start_col, end_col){
    let gradient = drawingContext.createLinearGradient(
      ...start, ...end
    );
    gradient.addColorStop(0, start_col);
    gradient.addColorStop(1, end_col);
    drawingContext.strokeStyle = gradient;
}

// Same color with a new alpha. alpha < 1 is treated as a 0-1 fraction, otherwise 0-255.
// Works regardless of the current colorMode.
function colTrans(col, alpha) {
    let l = color(col).levels;
    let a = constrain(alpha < 1 ? alpha : alpha / 255, 0, 1);
    return color(`rgba(${l[0]}, ${l[1]}, ${l[2]}, ${a})`);
}


function pointInPolygon(point, vertices) {
    const x = point[0]
    const y = point[1]

    let inside = false
    for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const xi = vertices[i][0],
        yi = vertices[i][1]
    const xj = vertices[j][0],
        yj = vertices[j][1]

    const intersect = yi > y != yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi
    if (intersect) inside = !inside
    }

    return inside
}

function chaikin(pts, iterations, threshold=0) {
    for (let iter = 0; iter < iterations; iter++) {
        let tmp = [];
        for (let i = 0; i < pts.length-1; i++) {
            let a = pts[i];
            let b = pts[i+1];
            if(dist(...a, ...b) < threshold) continue;
            let q = [0.75*a[0]+0.25*b[0], 0.75*a[1]+0.25*b[1]];
            let r = [0.25*a[0]+0.75*b[0], 0.25*a[1]+0.75*b[1]];
            tmp.push(q);
            tmp.push(r);
        }
        pts = tmp;
    }
    return pts;
}

function lerpPts(pts, t) {
    if (t < 0 || t > 1) {
        console.log("lerpPts: t must be between 0 and 1");
        return null;
    }
    let i = floor(t * (pts.length - 1));
    let i_next = min(i + 1, pts.length - 1);
    let local_t = (t * (pts.length - 1)) - i;
    return lerpPos(pts[i], pts[i_next], local_t);
}

function lerpColors(cols, t) {
    t = constrain(t, 0, 1);
    let i = floor(t * (cols.length - 1));
    let i_next = min(i + 1, cols.length - 1);
    let local_t = (t * (cols.length - 1)) - i;
    return lerpColor(cols[i], cols[i_next], local_t);
}

function avgCol(cols) {
    push();
    colorMode(RGB);
    let r = 0;
    let g = 0;
    let b = 0;
    let a = 0;
    for(let c of cols) {
        r += red(c);
        g += green(c);
        b += blue(c);
        a += alpha(c);
    }
    r = r / cols.length;
    g = g / cols.length;
    b = b / cols.length;
    a = a / cols.length;
    pop();
    return color(r, g, b, a);
}

// Points every `step` along a->b (arrays or p5.Vectors)
function ptsAB(a, b, step) {
    let pts = [];
    let d = a instanceof p5.Vector ? p5.Vector.dist(a, b) : dist(...a, ...b);
    let n = ceil(d/step);
    for (let i = 0; i <= n; i++) {
        pts.push(lerpPos(a, b, i/n));
    }
    return pts;
}


// line intercept math by Paul Bourke http://paulbourke.net/geometry/pointlineplane/
// Determine the intersection point of two line segments
// Return FALSE if the lines don't intersect
function intersect(x1, y1, x2, y2, x3, y3, x4, y4) {

  // Check if none of the lines are of length 0
	if ((x1 === x2 && y1 === y2) || (x3 === x4 && y3 === y4)) {
		return false
	}

	let denominator = ((y4 - y3) * (x2 - x1) - (x4 - x3) * (y2 - y1))

  // Lines are parallel
	if (denominator === 0) {
		return false
	}

	let ua = ((x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3)) / denominator
	let ub = ((x2 - x1) * (y1 - y3) - (y2 - y1) * (x1 - x3)) / denominator

  // is the intersection along the segments
	if (ua < 0 || ua > 1 || ub < 0 || ub > 1) {
		return false
	}

  // Return a object with the x and y coordinates of the intersection
	let x = x1 + ua * (x2 - x1)
	let y = y1 + ua * (y2 - y1)

	return [x, y]
}

function circPts(x, y, r, step) {
    let pts = [];
    let circum = 2 * PI * r;
    let n = ceil(circum/step);
    for (let i = 0; i < n; i++) {
        let a = map(i, 0, n, 0, TWO_PI);
        let px = x + cos(a)*r;
        let py = y + sin(a)*r;
        pts.push([px, py]);
    }
    return pts;
}

/* ---- From older util versions ---- */

function transCol(col, t) {
    return color(red(col), green(col), blue(col), 255*t);
}

function wobbleHSB(col, max = 0.1) {
    colorMode(HSB);
    let h = hue(col);
    let s = constrain(saturation(col) + random(-100*max, 100*max), 0, 100);
    let b = constrain(brightness(col) + random(-100*max, 100*max), 0, 100);
    let wobbled = color(h, s, b);
    colorMode(RGB);
    return wobbled;
}

function getPositions(num, sizeRange, failThreshold = 1000) {
    let positions = [];
    let failedAttempts = 0;

    while (positions.length < num && failedAttempts < failThreshold) {
        let x = random(width);
        let y = random(height);
        let size = random(...sizeRange);

        // check for overlap with existing positions
        let overlapping = false;
        for (let pos of positions) {
            let d = dist(x, y, pos[0], pos[1]);
            if (d < (size + pos[2]) * 0.3) { // 0.6 is a spacing factor
                overlapping = true;
                break;
            }
        }

        if (!overlapping) {
            positions.push([x, y, size]);
        } else {
            failedAttempts++;
        }
    }

    return positions;
}

function gradientBackground(bgCols, accentCols) {
    for(let i = 0; i < 3; i++) {
        let randomDir = random() * TAU;

        let pos1 = [width/2 + cos(randomDir)*width*0.66, height/2 + sin(randomDir)*height*0.66];
        let pos2 = [width/2 + cos(randomDir + PI)*width*0.66, height/2 + sin(randomDir + PI)*height*0.66];

        let col1 = random(bgCols);
        let col2 = lerpColor(random(accentCols), color(0), random(0.25, 0.75));

        col1 = transCol(col1, random());
        col2 = transCol(col2, random());

        linearGradient(...pos1, ...pos2, col1, col2);
        noStroke();
        blendMode(random([BLEND, MULTIPLY, SCREEN, OVERLAY, HARD_LIGHT]));
        rect(0, 0, width, height);
    }
    blendMode(BLEND);
}

function lerpBezier(p1, p2, p3, p4, t) {
    let x = bezierPoint(p1[0], p2[0], p3[0], p4[0], t);
    let y = bezierPoint(p1[1], p2[1], p3[1], p4[1], t);
    return [x, y];
}

function onScreen(x, y) {
    return x >= 0 || x < width || y >= 0 || y < height;
}

function randPosOnCircle(x, y, r) {
    let angle = random(TAU);
    let currR = sqrt(random())*r;
    return [
        x + cos(angle) * currR,
        y + sin(angle) * currR
    ];
}

function posToUV(x, y) {
    return [x/width, y/height];
}

function lerpPt(p1, p2, t) {
    let x = lerp(p1[0], p2[0], t);
    let y = lerp(p1[1], p2[1], t);
    return [x, y];
}

// lerpPt, but returns the endpoint itself when t is outside [0, 1] (strata)
function lerpPtClamped(p1, p2, t) {
    if(t <= 0) return p1;
    else if (t >= 1) return p2;
    else {
        let x = lerp(p1[0], p2[0], t);
        let y = lerp(p1[1], p2[1], t);
        return [x, y];
    }
}

// lerpPos for {x, y} objects instead of [x, y] arrays (fracti)
function lerpPosVec(p1, p2, t) {
    let x = lerp(p1.x, p2.x, t);
    let y = lerp(p1.y, p2.y, t);
    return [x, y];
}

// Pushes saturation/brightness toward 0 or 100 instead of jittering both ways (fracti)
function wobbleColRange(col, max = 0.1) {


    push();
    colorMode(HSB);

    let s = saturation(col);
    let b = brightness(col);

    let rCol = color(
        hue(col),
        random()>0.5 ? lerp(0, s, random(1-max, 1)) : lerp(s, 100, random(0, max)),
        random()>0.5 ? lerp(0, b, random(1-max, 1)) : lerp(b, 100, random(0, max))
    );

    pop();

    return rCol;
}

/* ---- From the 2026 sketches (modfield era) ---- */

function clamp(val, a, b) {
    return min(max(val, a), b);
}

function sum(arr) {
    return arr.reduce((a, b) => a + b, 0);
}

function zip(arrays) {
    return arrays[0].map((_, i) => arrays.map(array => array[i]));
}

function easeInQuart(x) {
    return x * x * x * x;
}

function easeOutQuart(x) {
    return 1 - pow(1 - x, 4);
}

function easeInOutQuart(x) {
    return x < 0.5 ? 8 * x * x * x * x : 1 - pow(-2 * x + 2, 4) / 2;
}

// 0 at x = 0 and 1, peaks at 1 when x = 0.5
function invParabola(x) {
    return -4 * (x - 0.5) * (x - 0.5) + 1;
}

function isOnScreen(pt, margin=0) {
    return pt[0] >= -margin && pt[0] <= width + margin && pt[1] >= -margin && pt[1] <= height + margin;
}

// Same hue/saturation, brightness set to amt (0-100)
function colBrightness(col, amt) {
    push();
    colorMode(HSB);
    let newCol = color(hue(col), saturation(col), amt);
    pop();
    return newCol;
}

// Resamples a polyline so consecutive points are at most `step` apart
function populatePts(pts, step) {
    let newPts = [];
    for (let i = 0; i < pts.length - 1; i++) {
        let abPts = ptsAB(pts[i], pts[i + 1], step);
        abPts.pop(); // avoid duplicating the next segment's start
        newPts.push(...abPts);
    }
    newPts.push(pts[pts.length - 1]);
    return newPts;
}

// Resamples a polyline into evenly spaced points (by t along the vertex list) about `step` apart
function populateVerts(verts, step) {
    let ct = 0;
    for(let i = 0; i < verts.length-1; i++) {
        ct += ceil(dist(...verts[i], ...verts[i+1]) / step);
    }

    let newVerts = [];
    let f = (t) => verts.length == 2 ? lerpPos(verts[0], verts[1], t) : lerpPts(verts, t);
    for(let i = 0; i < ct; i++) {
        newVerts.push(f(i / (ct - 1)));
    }
    return newVerts;
}

// Pixel filters: amount in [-1, 1]
function contrastFilter(amount) {
    amount = constrain(amount, -1, 1);
    let factor = (259 * (amount + 1)) / (255 * (1 - amount));

    loadPixels();
    for (let i = 0; i < pixels.length; i += 4) {
        pixels[i] = (pixels[i] - 128) * factor + 128;
        pixels[i + 1] = (pixels[i + 1] - 128) * factor + 128;
        pixels[i + 2] = (pixels[i + 2] - 128) * factor + 128;
    }
    updatePixels();
}

function saturateFilter(amount) {
    amount = constrain(amount, -1, 1);
    let factor = (259 * (amount + 1)) / (255 * (1 - amount));

    loadPixels();
    for (let i = 0; i < pixels.length; i += 4) {
        let gray = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
        pixels[i] = (pixels[i] - gray) * factor + gray;
        pixels[i + 1] = (pixels[i + 1] - gray) * factor + gray;
        pixels[i + 2] = (pixels[i + 2] - gray) * factor + gray;
    }
    updatePixels();
}
