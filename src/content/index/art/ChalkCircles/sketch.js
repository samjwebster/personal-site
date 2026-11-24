let granulated = false, renderGen = null, p = null;

function setup() {
    let cnv = createCanvas(window.innerWidth, window.innerHeight);
    cnv.parent("canvas_container");

    dim = min(width, height);

    let reset_button = document.getElementById("reset-button");
    reset_button.onclick = regenerate;

    regenerate();
}

function regenerate() {
    clear();

    p = new Palette("rampensau", 1, rampensauColors(round(random(3, 6))));

    if(random() < 0.05) {
        // Grayscale
        colorMode(HSB);
        for (let i = 0; i < p.colors.length; i++) {
            let c = p.colors[i];
            p.colors[i] = color(hue(c), 0, brightness(c) * random(0.25, 0.75));
        }
        colorMode(RGB);
    }

    let c = new Composition();
    renderGen = c.render();
    granulated = false;
    loop();
}

function draw() {
    let val = renderGen.next();
    if(val.done) {
        if(!granulated) {
            contrastFilter(random(0.025, 0.075));
            saturateFilter(random(0.025, 0.075));
            granulate(4);
            granulated = true;
        }
        noLoop();
    }
}

class Composition {
    constructor() {
        this.shapes = [];
        this.setup();
    }

    setup() {
        // Pack circles, shrinking as placements start failing
        let sizeRange = [0.08 * min(width, height), 0.01 * min(width, height)];
        let t = 0;
        let pad = 0.005 * min(width, height);

        while(t < 1) {
            let sz = lerp(...sizeRange, t);
            let pos = [random() * width, random() * height];

            let pass = true;
            for(let s of this.shapes) {
                let d = dist(pos[0], pos[1], s.pos[0], s.pos[1]);
                if(d < (sz + s.sz + pad)) {
                    pass = false;
                    break;
                }
            }

            if(pass) {
                this.shapes.push({pos: pos, sz: sz});
            } else {
                t += 0.0005;
            }
        }

        this.shapes = shuffleArray(this.shapes);
    }

    *render() {
        background(lerpColor(p.r(), color(240), 0.85));
        yield;

        let chalkSizeRange = [0.015 * min(width, height), 0.035 * min(width, height)];
        let chalkJitterRange = [0.04, 0.07];

        noStroke();
        for(let s of this.shapes) {
            let chalkSz = random(...chalkSizeRange);

            let paths = random() < 0.5 ? calcHatchedCircle(s.pos, s.sz, chalkSz) : calcConcentricCircles(s.pos, s.sz, chalkSz);

            let nd = 32/min(width, height);
            let n = noise(s.pos[0] * nd, s.pos[1] * nd);
            let cols = [p.getFloat(n), p.r()];

            paths = paths.reverse();

            for(let i = 0; i < paths.length; i++) {
                chalkDraw(paths[i], cols[i % 2 == 0 ? 0 : 1], chalkSz/2.1, random(...chalkJitterRange));
                yield;
            }
        }
        yield;
    }
}

function calcConcentricCircles(pos, r, step) {
    // n concentric circles filling in the whole circle based on a separation step
    let paths = [];
    let n = ceil(r / step);
    for(let i = 0; i < n; i++) {
        paths.push(circleToPath(pos, r - i * step));
    }
    return paths;
}

function circleToPath(pos, r) {
    let step = 0.005 * min(width, height);
    let n = floor(TAU * r / step);
    let path = [];
    let aOffset = random(TAU);
    let pathPad = 2;
    for(let i = 0; i < n + pathPad; i++) {
        let a = aOffset + map(i, 0, n, 0, TAU);
        path.push([
            pos[0] + cos(a) * r,
            pos[1] + sin(a) * r
        ]);
    }
    return path;
}

function abToPath(posA, posB, step) {
    let d = dist(posA[0], posA[1], posB[0], posB[1]);
    let n = floor(d / step);
    let path = [];
    for(let i = 0; i <= n; i++) {
        path.push(lerpPos(posA, posB, map(i, 0, n, 0, 1)));
    }
    return path;
}

function calcHatchedCircle(pos, r, step) {
    let paths = [];
    // 1. The outer path
    paths.push(circleToPath(pos, r));

    // 2. Hatch lines at a random angle, spaced by step
    let hatchAngle = random(TAU);
    let hatchDir = [cos(hatchAngle), sin(hatchAngle)];
    let hatchPerpDir = [-hatchDir[1], hatchDir[0]];

    // 3. Bounding box of the circle
    let minX = pos[0] - r;
    let maxX = pos[0] + r;
    let minY = pos[1] - r;
    let maxY = pos[1] + r;

    // 4-5. Enough hatch lines to cover the bounding box
    let hatchSpacing = step;
    let numHatchLines = ceil((maxX - minX) / hatchSpacing) + ceil((maxY - minY) / hatchSpacing);

    let isInCircle = (p) => dist(p[0], p[1], pos[0], pos[1]) <= r;

    // 6. Clip each hatch line to the circle
    for(let i = -numHatchLines; i <= numHatchLines; i++) {
        let offset = i * hatchSpacing;
        let lineStart = [
            pos[0] + hatchDir[0] * offset - hatchPerpDir[0] * (maxY - minY),
            pos[1] + hatchDir[1] * offset - hatchPerpDir[1] * (maxY - minY)
        ];
        let lineEnd = [
            pos[0] + hatchDir[0] * offset + hatchPerpDir[0] * (maxY - minY),
            pos[1] + hatchDir[1] * offset + hatchPerpDir[1] * (maxY - minY)
        ];

        let linePath = abToPath(lineStart, lineEnd, step / 2);

        let clippedPath = [];
        for(let j = 0; j < linePath.length - 1; j++) {
            let p1 = linePath[j];
            let p2 = linePath[j + 1];
            if(isInCircle(p1) && isInCircle(p2)) {
                clippedPath.push(p1);
            } else if(isInCircle(p1) && !isInCircle(p2)) {
                // Binary search for the circle edge
                let dir = [p2[0] - p1[0], p2[1] - p1[1]];
                let low = 0, high = 1;
                while(high - low > 0.001) {
                    let t = (low + high) / 2;
                    if(isInCircle([p1[0] + dir[0] * t, p1[1] + dir[1] * t])) {
                        low = t;
                    } else {
                        high = t;
                    }
                }
                clippedPath.push([p1[0] + dir[0] * low, p1[1] + dir[1] * low]);
            }
        }
        if(clippedPath.length > 1) {
            paths.push(clippedPath);
        }
    }

    return paths;
}
