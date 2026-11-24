// Shares its composition code (and shift_shapes.js) with Isogons; this one uses the
// "sketchy" render method: filled bands with stippled, hand-drawn edges over soft shadows.
let granulated = false, renderGen = null, p = null;
let segId = 0, shapeStep;
let one_mm, mf;

let config;

function initConfig() {
    config = {
        // Shape Computation
        qtRMult: 0.9,

        // Shape Filtering
        doMinSizeFilter: random([true, false]),
        doMaxSizeFilter: random([true, false]),
        doRandomFilter: random([true, false]),

        // Rendering
        segmentColorMode: random(["phase", "idPhase"]),
        segmentAccentMode: random(["mod", "noise", "phase", "idPhase"]),
    }
}

function setup() {
    let cnv = createCanvas(window.innerWidth, window.innerHeight);
    cnv.parent("canvas_container");

    dim = min(width, height);

    // Originally a 200mm-wide (4:5) canvas
    one_mm = dim / 200;

    let reset_button = document.getElementById("reset-button");
    reset_button.onclick = regenerate;

    regenerate();
}

function regenerate() {
    clear();
    initConfig();
    segId = 0;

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

    mf = modfield.generateRandomFieldGroup({
        w: width, h: height,
        fieldOptions: {fieldTypes: ["line"]}
    });

    shapeStep = one_mm * random(0.60, 0.90);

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
        let numShapes = round(random(4, 8));
        this.renderShapes = [];
        this.maxShapeSize = 0;
        while(this.renderShapes.length < numShapes) {
            let option = random(["line", "bezier", "polygon", "ellipse"]);
            let shapes = [];
            if(option == "line") {
                shapes.push(makeRandomLine());
            } else if(option == "bezier") {
                shapes.push(makeRandomBezier());
            } else if(option == "ellipse") {
                shapes.push(makeRandomEllipse());
            } else {
                shapes.push(makeRandomPolygon(round(random(3, 8))));
            }

            if(random() < 0.20) {
                shapes.push(makeSymmetric(shapes[0]));
            } else if (random() < 0.20) {
                let pivot = [
                    random(0.25, 0.75) * width,
                    random(0.25, 0.75) * height
                ];
                let count = random([2, 3, 5, 7])
                shapes = [...shapes, ...makeNRotations(shapes[0], pivot, count)];
            }

            for(let s of shapes) {
                this.maxShapeSize = max(this.maxShapeSize, s.size);
                this.renderShapes.push(s);
            }
        }

        this.qt = new QuadTree(new Rectangle(width/2, height/2, width * 1.25, height * 1.25), 4);

        this.checkIntersection = true;
        this.calculate();
    }

    calculate() {
        this.renderSegs = [];

        while(this.renderShapes.length > 0) {
            let newRenderShapes = [];
            while(this.renderShapes.length > 0) {
                let renderShape = this.renderShapes.pop();

                let finished = renderShape.update();
                if(!finished) {
                    newRenderShapes.push(renderShape);
                }

                let currId = segId;
                let segData = {
                    id: currId,
                    size: renderShape.size,
                    iter: renderShape.iters,
                    phase: renderShape.phase,
                    xRange: renderShape.xRange,
                    yRange: renderShape.yRange
                }
                segId += 1;
                let currSeg = [];
                for(let i = 0; i < renderShape.segments.length; i++) {
                    let seg = renderShape.segments[i];
                    let data = {
                        size: renderShape.size,
                        xRange: renderShape.xRange,
                        yRange: renderShape.yRange
                    };

                    if(this.addSegmentToQt(seg, currId, data)) {
                        currSeg.push(seg);
                    } else if (currSeg.length > 0) {
                        this.renderSegs.push(new RenderSegment(currSeg, currId, segData));
                        currSeg = [];
                    }
                }
                if(currSeg.length > 0) {
                    this.renderSegs.push(new RenderSegment(currSeg, currId, segData));
                }
            }
            this.renderShapes = newRenderShapes;
        }

        if(config.doMinSizeFilter || config.doMaxSizeFilter) {
            let avgRenderSegLength = this.renderSegs.reduce((acc, seg) => acc + seg.length, 0) / this.renderSegs.length;
            let lowerThreshold = config.doMinSizeFilter ? random() < 0.50 ? 0 : avgRenderSegLength * random(0.25, 0.75) : 0;
            let upperThreshold = config.doMaxSizeFilter ? random() < 0.5 ? Infinity : avgRenderSegLength * random(6, 12) : Infinity;
            this.renderSegs = this.renderSegs.filter((seg) => seg.length >= lowerThreshold && seg.length <= upperThreshold);
        }

        if(config.doRandomFilter) {
            let removeChance = random(0.025, 0.1);
            this.renderSegs = this.renderSegs.filter((seg) => random() > removeChance);
        }
    }

    inQt(pt) {
        return this.qt.inBounds(pt[0], pt[1]);
    }

    addSegmentToQt(seg, id, data) {
        if(!isOnScreen(seg[0]) && !isOnScreen(seg[1])) return false;

        if(!this.inQt(seg[0]) || !this.inQt(seg[1])) return false;

        if(!valInRange(seg[0][0], data.xRange) || !valInRange(seg[1][0], data.xRange)) return false;
        if(!valInRange(seg[0][1], data.yRange) || !valInRange(seg[1][1], data.yRange)) return false;

        let ctr = [
            (seg[0][0] + seg[1][0]) / 2,
            (seg[0][1] + seg[1][1]) / 2
        ];

        data.seg = seg;

        let r = this.maxShapeSize * config.qtRMult;

        let query = new Circle(ctr[0], ctr[1], r);
        let found = this.qt.query(query);

        let nBeforeFilter = found.length;
        found = found.filter(p => p.id != id);
        let nAfterFilter = found.length;

        // Too many segments of the same id in the area
        if(nBeforeFilter - nAfterFilter > 8) return false;

        if(found.length) {
            if(!this.checkIntersection) return false;
            for(let p of found) {
                let otherSeg = p.data;
                let d = dist(ctr[0], ctr[1], p.x, p.y);
                if (d <= data.size + otherSeg.size) {
                    return false;
                }
            }
        }

        // Insert a point at the center and at each endpoint
        this.qt.insert({x: ctr[0], y: ctr[1], id: id, data: data});
        this.qt.insert({x: seg[0][0], y: seg[0][1], id: id, data: "don't render"});
        this.qt.insert({x: seg[1][0], y: seg[1][1], id: id, data: "don't render"});

        return true;
    }

    renderSegmentShadows() {
        let sg = createGraphics(width, height); // shadow graphic
        sg.clear();

        sg.strokeWeight(shapeStep);
        sg.noFill();
        sg.stroke(color(0));

        for(let s of this.renderSegs) {
            sg.beginShape();
            for (let p of s.pts) {
                sg.vertex(p[0], p[1]);
            }
            sg.endShape();
        }

        sg.fill(0);
        sg.stroke(0);
        sg.erase(150, 150);
        sg.rect(0, 0, width, height);
        sg.noErase();

        let blurAmt = str(ceil(0.01 * min(width, height)));
        drawingContext.filter = `blur(${blurAmt}px)`;
        image(sg, 0, 0, width, height);
        drawingContext.filter = 'none';
        sg.remove();
    }

    renderSolidBg(dark=null) {
        let bgCol = p.r();
        colorMode(HSB);
        let l;
        if(dark != null) {
            l = dark ? 12 : 85;
        } else {
            l = random([12, 85]);
        }
        background(color(hue(bgCol), saturation(bgCol) * random(0.125, 0.40), l));
        colorMode(RGB);
    }

    *renderSketchy() {
        this.renderSolidBg();
        yield;

        this.renderSegmentShadows();
        yield;

        for(let s of this.renderSegs) {
            s.render();
            yield;
        }
    }

    *render() {
        // Only hand control back to the browser every 75 steps
        let skipper = 75;
        let ctr = 0;
        for(let _ of this.renderSketchy()) {
            ctr += 1;
            if(ctr % skipper == 0) yield;
        }
    }
}

class RenderSegment {
    constructor(segs, id, data) {
        this.pts = [];
        this.ctr = [0,0]
        for(let s of segs) {
            this.pts.push(s[0]);
            this.ctr[0] += s[0][0];
            this.ctr[1] += s[0][1];
        }
        this.pts.push(segs[segs.length - 1][1]);
        this.ctr[0] /= this.pts.length;
        this.ctr[1] /= this.pts.length;

        this.length = segs.length;
        this.id = id;

        let nDetail = 8;
        this.n = noise(this.ctr[0] / min(width, height) * nDetail, this.ctr[1] / min(width, height) * nDetail);
        this.modval = mf.mod(this.ctr);
        this.size = data.size;
        this.iter = data.iter;
        this.phase = data.phase;

        // The accent color is picked from the opposite end of the palette, then the two swap
        this.accent = wobbleCol(p.getFloat(this.colorT(config.segmentColorMode)));
        this.col = wobbleCol(p.getFloat(1 - this.colorT(config.segmentAccentMode)));

        this.computeBand();
    }

    colorT(mode) {
        if(mode == "mod") return this.modval;
        if(mode == "noise") return this.n;
        if(mode == "phase") return (this.iter % this.phase) / this.phase;
        if(mode == "idPhase") return (this.id % p.colors.length) / p.colors.length;
    }

    render() {
        drawSketchyPolygon(this.bandVerts, this.col, this.accent);
    }

    // Offsets the path to both sides by a noisy width, giving a closed band
    computeBand() {
        let leftAngles = [];
        let rightAngles = [];
        for(let i = 0; i < this.pts.length - 1; i++) {
            let vecA = createVector(...this.pts[i]);
            let vecB = createVector(...this.pts[i + 1]);
            let dirBetween = p5.Vector.sub(vecB, vecA);
            leftAngles.push(dirBetween.copy().rotate(-HALF_PI).normalize());
            rightAngles.push(dirBetween.copy().rotate(HALF_PI).normalize());
        }
        leftAngles.push(leftAngles[leftAngles.length - 1]);
        rightAngles.push(rightAngles[rightAngles.length - 1]);

        let dim = min(width, height);
        let det = 64;
        let nAtPos = (p) => noise((p[0]/dim) * det, (p[1]/dim) * det, (this.iter / this.phase) * det);

        let maxOffset = this.size;
        let leftEdge = [];
        let rightEdge = [];

        for(let i = 0; i < this.pts.length; i++) {
            let p = this.pts[i];
            let offset = maxOffset * lerp(0.20, 1.0, nAtPos(p));

            leftEdge.push([
                p[0] + leftAngles[i].x * offset,
                p[1] + leftAngles[i].y * offset
            ]);
            rightEdge.push([
                p[0] + rightAngles[i].x * offset,
                p[1] + rightAngles[i].y * offset
            ]);
        }
        this.leftEdge = leftEdge;
        this.rightEdge = rightEdge;
        this.bandVerts = leftEdge.concat(rightEdge.slice().reverse());
    }
}

function drawSketchyPolygon(pts, fillCol, strokeCol) {
    noStroke();
    fill(fillCol);
    beginShape();
    for(let p of pts) {
        vertex(...p);
    }
    endShape(CLOSE);

    let strokeColOptions = [];
    let nStrokeCols = 5;
    for(let i = 0; i < nStrokeCols; i++) {
        let opacity = 0.25 + 0.25 * (i/(nStrokeCols-1));
        strokeColOptions.push(color(red(strokeCol), green(strokeCol), blue(strokeCol), opacity * 255));
    }

    let strokeRRange = [
        0.25 * shapeStep,
        0.50 * shapeStep
    ];

    let strokeOffsetStd = 0.125 * shapeStep;

    let substep = 0.125 * shapeStep;
    for(let i = 0; i < pts.length; i++) {
        let a = pts[i];
        let b = pts[(i + 1) % pts.length];
        let subpts = ptsAB(a, b, substep);
        for(let j = 0; j < subpts.length - 1; j++) {
            let pt = subpts[j];
            let offsetAmount = randomGaussian(0, strokeOffsetStd);
            let offsetAngle = random(TAU);

            pt[0] += cos(offsetAngle) * offsetAmount;
            pt[1] += sin(offsetAngle) * offsetAmount;

            if(!isOnScreen(pt)) continue;

            fill(random(strokeColOptions));
            circle(...pt, random(...strokeRRange));
        }
    }
}

function valInRange(val, range) {
    return val >= range[0] && val <= range[1];
}
