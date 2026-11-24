class ShiftShape {
    constructor(vertTuples, closed=false) {
        this.type = "line";
        this.vertTuples = vertTuples;
        this.size = random(0.75, 3.0) * shapeStep;
        this.t = 0;

        this.maxIters = 0;
        for(let [a, b] of vertTuples) {
            this.maxIters += dist(...a, ...b) / shapeStep;
        }
        // Average number of sizes we can fit between pairs
        this.maxIters = ceil(this.maxIters / this.vertTuples.length);

        this.iters = 0;

        this.phase = round(random(1, 10));
        this.closed = closed;
        this.segments = [];

        let paddingDim = min(width, height);
        // this.xRange = [random(-0.2, 0.3) * paddingDim, width + random(-0.3, 0.2) * paddingDim];
        // this.yRange = [random(-0.2, 0.3) * paddingDim, height + random(-0.3, 0.2) * paddingDim];

        let amt = () => random(0.05, 0.15) * paddingDim;

        this.xRange = [amt(), width - amt()];
        this.yRange = [amt(), height - amt()];

        // this.padding = random() < 0.5 ?
        //     -0.1 * min(width, height) : // offscreen
        //     random(0.05, 0.15) * min(width, height); // on-screen

        this.updateSegments();
    }

    inBounds(x, y) {
        return valInRange(x, this.xRange) && valInRange(y, this.yRange);
    }

    updateSegments() {
        let segs = [];

        let iterPairs = [];

        if(!this.closed) {
            for(let i = 0; i < this.vertTuples.length - 1; i++) {
                let posA = lerpPos(...this.vertTuples[i], this.t);
                let posB = lerpPos(...this.vertTuples[i + 1], this.t);
                iterPairs.push([posA, posB]);
            }
        } else {
            for(let i = 0; i < this.vertTuples.length; i++) {
                let posA = lerpPos(...this.vertTuples[i], this.t);
                let posB = lerpPos(...this.vertTuples[(i + 1) % this.vertTuples.length], this.t);
                iterPairs.push([posA, posB]);
            }
        }

        for(let [posA, posB] of iterPairs) {
            let d = dist(posA[0], posA[1], posB[0], posB[1]);
            let ct = ceil(d / shapeStep);
            for(let j = 0; j < ct; j++) {
                let t = j / ct;
                let t1 = (j + 1) / ct;
                let a = lerpPos(posA, posB, t);
                let b = lerpPos(posA, posB, t1);
                segs.push([a, b]);
            }
        }

        this.segments = segs;
    }

    update() {
        this.t = constrain(this.iters/this.maxIters, 0, 1);
        this.updateSegments();
        this.iters++;
        if (this.iters > this.maxIters + 1) return true;
    }
}

class ShiftBezier extends ShiftShape {
    constructor(vertPairs, size) {
        super(vertPairs, size); // [anchor1, control1, control2, anchor2]
        this.type = "bezier";
    }

    updateSegments() {
        let anchor1 = lerpPos(...this.vertTuples[0], this.t);
        let control1 = lerpPos(...this.vertTuples[1], this.t);
        let control2 = lerpPos(...this.vertTuples[2], this.t);
        let anchor2 = lerpPos(...this.vertTuples[3], this.t);

        let dApprox = dist(...anchor1, ...control1) + dist(...control1, ...control2) + dist(...control2, ...anchor2);
        dApprox *= 0.75;
        let ct = ceil(dApprox / shapeStep);

        let pts = [];
        for(let i = 0; i <= ct; i++) {
            let t = i / ct;
            let x = bezierPoint(anchor1[0], control1[0], control2[0], anchor2[0], t);
            let y = bezierPoint(anchor1[1], control1[1], control2[1], anchor2[1], t);
            if(i > 0 && dist(...pts[pts.length - 1], x, y) < 0.5 * shapeStep) continue; // avoid super dense curves
            pts.push([x, y]);
        }

        let segs = [];
        for(let i = 0; i < pts.length - 1; i++) {
            segs.push([pts[i], pts[i + 1]]);
        }

        this.segments = segs;
    }
}

class ShiftPolygon extends ShiftShape {
    constructor(vertTuples) {
        super(vertTuples, true);
        this.type = "polygon";
    }
}

function randPosNearPos(pos, amt) {
    let a = random()*TAU;
    let r = random(0.5, 1) * amt;
    let x = pos[0] + cos(a) * r;
    let y = pos[1] + sin(a) * r;
    return [x, y];
}

function randomOffOnPts(backsetAmt = 0.5) {
    let offscreenPoints = [
        [-backsetAmt * width, random() * height],
        [(1 + backsetAmt) * width, random() * height],
        [random() * width, -backsetAmt * height],
        [random() * width, (1 + backsetAmt) * height]
    ];
    offscreenPoints = shuffleArray(offscreenPoints);
    if(random() < 0.25) {
        let a = random([0, 1, 2, 3]);
        let b = random([0, 1, 2, 3].filter(i => i != a));
        if(random() < 0.5) {
            offscreenPoints[b][0] = offscreenPoints[a][0];
        } else {
            offscreenPoints[b][1] = offscreenPoints[a][1];
        }
    }

    let onscreenPoints = [
        [random(0, 0.5) * width, random(0, 0.5) * height],
        [random(0.5, 1) * width, random(0, 0.5) * height],
        [random(0, 0.5) * width, random(0.5, 1) * height],
        [random(0.5, 1) * width, random(0.5, 1) * height]
    ];
    onscreenPoints = shuffleArray(onscreenPoints);
    if(random() < 0.25) {
        let a = random([0, 1, 2, 3]);
        let b = random([0, 1, 2, 3].filter(i => i != a));
        if(random() < 0.5) {
            onscreenPoints[b][0] = onscreenPoints[a][0];
        } else {
            onscreenPoints[b][1] = onscreenPoints[a][1];
        }
    }

    return [offscreenPoints, onscreenPoints];
}

function makeRandomLine() {
    
    let offscreenPoints, onscreenPoints;
    [offscreenPoints, onscreenPoints] = randomOffOnPts();
    let d = min(width, height);

    let aPair = [offscreenPoints[0], randPosNearPos(random([offscreenPoints[0], random(onscreenPoints)]), d)];
    if(random() < 0.5) aPair = aPair.reverse();

    let bPair = [offscreenPoints[1], randPosNearPos(random([offscreenPoints[1], random(onscreenPoints)]), d)];
    if(random() < 0.5) bPair = bPair.reverse();

    return new ShiftShape([aPair, bPair], false);
}

function makeRandomBezier() {
    let offscreenPoints, onscreenPoints;
    [offscreenPoints, onscreenPoints] = randomOffOnPts();

    let anchor1 = [offscreenPoints[0], offscreenPoints[1]];
    let anchor2 = [offscreenPoints[2], offscreenPoints[3]];

    let chance = 0.75;
    if(random() < chance) {
        let i = random([0, 1]);
        anchor1[i] = random(onscreenPoints);
        chance *= 0.5;
    }
    if(random() < chance) {
        let i = random([0, 1]);
        anchor2[i] = random(onscreenPoints);
    }

    let d = min(width, height);
    let controlT = 0.1
    let control1 = [
        randPosNearPos(lerpPos(anchor1[0], anchor2[0], controlT), d),
        randPosNearPos(lerpPos(anchor1[1], anchor2[1], controlT), d)
    ];

    let control2 = [
        randPosNearPos(lerpPos(anchor1[0], anchor2[0], 1-controlT), d),
        randPosNearPos(lerpPos(anchor1[1], anchor2[1], 1-controlT), d)
    ];

    return new ShiftBezier([anchor1, control1, control2, anchor2]);
}

function makeRandomPolygon(numVerts) {
    
    let sizeRange = [0.45, 0.90];
    let sizeA = random(...sizeRange) * min(width, height);
    let sizeB = sizeA / random(2.5, 4.0);

    let center = [random(0.2, 0.8) * width, random(0.2, 0.8) * height];

    let aOffset = random() * TAU;
    let swap = random() < 0.5;

    let vertPairs = [];

    for(let i = 0; i < numVerts; i++) {
        let t = i / numVerts;
        let t1 = (i+1) / numVerts;
        let aRange = [
            aOffset + t * TAU,
            aOffset + t1 * TAU
        ];

        let a = random(...aRange);
        let rA = random(0.75, 1.25) * sizeA;
        let rB = random(0.75, 1.25) * sizeB;

        let posA = [
            center[0] + cos(a) * rA,
            center[1] + sin(a) * rA
        ];

        let posB = [
            center[0] + cos(a) * rB,
            center[1] + sin(a) * rB
        ];
        
        if(swap) {
            vertPairs.push([posB, posA]);
        } else {
            vertPairs.push([posA, posB]);
        }
    }

    return new ShiftPolygon(vertPairs);
}

function makeRandomEllipse() {
    let sizeA = random(0.45, 0.90) * min(width, height);
    let sizeB = sizeA / random(2.5, 4.0);

    let center = [random(0.2, 0.8) * width, random(0.2, 0.8) * height];

    let rModXA = random(0.75, 1.5);
    let rModYA = random(0.75, 1.5);
    let rModXB = random(0.75, 1.5);
    let rModYB = random(0.75, 1.5);

    let numVerts = max(sizeA, sizeB) / shapeStep * 3;

    let aOffset = random() * TAU;

    let vertPairs = [];

    for(let i = 0; i < numVerts; i++) {
        let t = i / numVerts;

        let a = aOffset + t * TAU;

        let posA = [
            center[0] + cos(a) * sizeA * rModXA,
            center[1] + sin(a) * sizeB * rModYA
        ];

        let posB = [
            center[0] + cos(a) * sizeA * rModXB,
            center[1] + sin(a) * sizeB * rModYB
        ];

        vertPairs.push([posA, posB]);
    }

    return new ShiftPolygon(vertPairs);
}

function reflectPointAcrossLine(pt, linePt, angle) {
    // Reflects a point across a line defined by a point and an angle (in radians)
    let dx = pt[0] - linePt[0];
    let dy = pt[1] - linePt[1];

    let cosA = cos(angle);
    let sinA = sin(angle);

    let xRot = cosA * dx + sinA * dy;
    let yRot = -sinA * dx + cosA * dy;

    let yRotReflected = -yRot;

    let xFinal = cosA * xRot - sinA * yRotReflected + linePt[0];
    let yFinal = sinA * xRot + cosA * yRotReflected + linePt[1];

    return [xFinal, yFinal];
}

function randomlyReflectPairs(vertTuples) {
    let center = [random(0.2, 0.8) * width, random(0.2, 0.8) * height];
    let angle = random(TAU);

    let reflectedVertTuples = vertTuples.map((tuple) => {
        let a = reflectPointAcrossLine(tuple[0], center, angle);
        let b = reflectPointAcrossLine(tuple[1], center, angle);
        return [a, b];
    });

    return reflectedVertTuples;
}

function makeSymmetric(shape) {
    let reflectedTuples = randomlyReflectPairs(shape.vertTuples);
    if(shape.type === "line") {
        return new ShiftShape(reflectedTuples, shape.closed);
    } else if(shape.type === "bezier") {
        return new ShiftBezier(reflectedTuples);
    } else if(shape.type === "polygon") {
        return new ShiftPolygon(reflectedTuples);
    }
}

function makeNRotations(shape, pivot, n) {
    n = round(n);
    if(n < 1) return [];

    let angleStep = TAU / n;

    let rotatedShapes = [];

    for(let i = 1; i < n; i++) {
        let angleOffset = i * angleStep;
        let rotatedVertTuples = shape.vertTuples.map((tuple) => {
            return tuple.map((point) => {
                let dx = point[0] - pivot[0];
                let dy = point[1] - pivot[1];
                let cosAngle = cos(angleOffset);
                let sinAngle = sin(angleOffset);

                return [
                    pivot[0] + dx * cosAngle - dy * sinAngle,
                    pivot[1] + dx * sinAngle + dy * cosAngle
                ];
            });
        });
        if(shape.type === "line") {
            rotatedShapes.push(new ShiftShape(rotatedVertTuples, shape.closed));
        } else if(shape.type === "bezier") {
            rotatedShapes.push(new ShiftBezier(rotatedVertTuples));
        } else if(shape.type === "polygon") {
            rotatedShapes.push(new ShiftPolygon(rotatedVertTuples));
        }
    }

    return rotatedShapes;
}