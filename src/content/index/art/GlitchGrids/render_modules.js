// Render pipes 

class RenderPipe1 {
    constructor() {
        this.thresh = random(0.05, 0.15);
    }

    init() {
        stroke(shapeCol);
        noFill();
        // rectMode(CENTER);
    }

    update() {
        return;
    }

    render(c) {
        if (c.compVals[0] < this.thresh) return;
        let t = map(c.compVals[0], this.thresh, 1, 0, 1);
        let col = lerpColor(bgCol, shapeCol, t);
        // rect(...c.ctr, c.w * t, c.h * t);

        solidRect(c.x, c.y, c.w, c.h, col);
    }
}

class RenderPipe2 {
    constructor() {
        this.separateThresh = random(0.40, 0.60);
        this.circleThresh = lerp(this.separateThresh, 1, random(0.2, 0.8));

        this.circleTmap = random([[0, 1], [1, 0]]);
        this.rectTmap = random([[0, 1], [1, 0]]);
    }

    init() {
        stroke(shapeCol);
        noFill();
        rectMode(CENTER);
    }

    update() {
        return;
    }

    render(c) {
        if (c.compVals[0] > this.separateThresh) {
            if (c.compVals[0] > this.circleThresh) {
                let t = map(c.compVals[0], this.circleThresh, 1, ...this.circleTmap);
                t = invParabola(t);
                outlineCirc(c.ctr[0], c.ctr[1], t * (c.minDim / 2), shapeCol);
            }
            return;
        } else {
            let t = map(c.compVals[0], 0, this.separateThresh, ...this.rectTmap);
            t = invParabola(t);
            solidRect(c.ctr[0], c.ctr[1], c.w * t, c.h * t, shapeCol);
        }
    }
}

class RenderPipe3 {
    constructor(dir = "horz") {
        this.threshold = random(0.15, 0.30);
        this.ease = random([easeInQuart, easeOutQuart, easeInOutQuart]);
        this.linesModule = new LinesRenderModule(dir);
    }

    init() {
        stroke(shapeCol);
        noFill();
    }

    update() {
        return;
    }

    render(c) {
        if (c.compVals[0] < this.threshold) return;
        let t = map(c.compVals[0], this.threshold, 1, 0, 1);
        t = this.ease(t);
        this.linesModule.render(c, t);
    }
}

class RenderPipe4 {
    constructor() {
        this.vertPipe = new RenderPipe3("vert");
    }

    update() {
        return;
    }

    init() {
        this.vertPipe.init();
    }

    render(c) {
        this.vertPipe.render(c);
    }
}

class RenderPipe5 {
    constructor() {
        this.threshold = random(0.15, 0.30);
        // this.band = new BandModule([0.08, 0.12], [0.125, 0.33]);
        this.cluster = new ClusterModule(2, [0.25, 0.40]);

        this.linesHorz = new LinesRenderModule("horz");
        this.linesVert = new LinesRenderModule("vert");
    }

    update() {
        return;
    }

    init() {
        stroke(shapeCol);
        noFill();
    }

    render(c) {
        if (c.compVals[0] < this.threshold) return;
        let t = map(c.compVals[0], this.threshold, 1, 0, 1);

        let [cluster_val, cluster_id] = this.cluster.nearestCluster(t);
        if (cluster_val < 0.01) return;
        if (cluster_id % 2 === 0) {
            this.linesHorz.render(c, cluster_val);
        } else {
            this.linesVert.render(c, cluster_val);
        }
    }
}

class RenderPipe6 {
    constructor() {
        this.threshold = random(0.15, 0.30);

        this.linesHorz = new LinesRenderModule("horz");
        this.linesVert = new LinesRenderModule("vert");

        this.ease = random([easeInQuart, easeOutQuart, easeInOutQuart]);
    }

    update() {
        return;
    }

    init() {
        stroke(shapeCol);
        noFill();
    }

    render(c) {
        if (c.compVals[0] < this.threshold) return;
        let t = map(c.compVals[0], this.threshold, 1, 0, 1);
        t = this.ease(t);

        let horz = (c.compVals.length > 1) ? c.compVals[1] % 2 == 0 : round(t * 8) % 2 == 0;
        if (horz) {
            this.linesHorz.render(c, t);
        } else {
            this.linesVert.render(c, t);
        }
    }
}

class RenderPipe7 {
    constructor() {
        this.threshold = random(0.15, 0.30);
        this.ease = random([easeInQuart, easeOutQuart, easeInOutQuart]);

        this.ctWaves = 1;
        this.maxAmp = cellH / 2;
        this.numVerts = 20;

        this.freq = 1;
        this.phase = 0;

    }

    init() {
        stroke(shapeCol);
        noFill();
    }

    update() {
        this.phase = getTime() * 0.5 * TWO_PI;
        return;
    }

    render(c) {
        if (c.compVals[0] < this.threshold) return;
        let t = map(c.compVals[0], this.threshold, 1, 0, 1);
        t = this.ease(t);

        let waveAmp = this.maxAmp * (1 - t);
        beginShape();
        for (let i = 0; i < this.numVerts; i++) {
            let ptT = i / (this.numVerts - 1);
            let x = c.x + ptT * c.w;
            let y = c.y + c.h / 2 + waveAmp * sin(this.freq * ptT * TWO_PI + this.phase);
            vertex(x, y);
        }
        endShape();
    }

}

class RenderPipe8 {
    constructor() {
        this.threshold = random(0.15, 0.30);
        this.noise = new NoiseModule([15000, 15000, 0.5]);
        this.noiseDetailMults = [1, 1, 1];

        this.minPts = 3;
        this.maxPts = 8;

        this.offsetStrength = 1.0;

        this.time = 0;

        this.nNormCache = {};
    }

    init() {
        stroke(shapeCol);
        noFill();
    }

    update() {
        this.time = getTime() * 1;
        return;
    }

    getPts(c) {
        let nNormCacheKey = `${c.ctr[0]},${c.ctr[1]}`;
        if (!this.nNormCache[nNormCacheKey]) {
            let nNorms = []
            for (let i = 0; i < this.maxPts; i++) {
                let t = map(i, 0, this.maxPts - 1, 0, 1);
                let nSamplePos = [
                    c.ctr[0] - (c.w / 4) + (t * (c.w / 2)),
                    c.ctr[1] - (c.h / 4) + (t * (c.h / 2))
                ];
                let nSamplePosNorm = this.noise.norm(...nSamplePos);
                nNorms.push(nSamplePosNorm);
            }
            this.nNormCache[nNormCacheKey] = nNorms;
        }

        let pts = [];
        for (let i = 0; i < this.maxPts; i++) {
            let nSamplePosNorm = this.nNormCache[nNormCacheKey][i];
            let n = this.noise.n([nSamplePosNorm[0], nSamplePosNorm[1], this.time]);

            let a = n * TAU;
            let offX = c.w * this.offsetStrength;
            let offY = c.h * this.offsetStrength;
            let px = c.x + sin(a) * offX;
            let py = c.y + cos(a) * offY;
            pts.push([px, py]);
        }
        return pts;
    }

    render(c) {
        if (c.compVals[0] < this.threshold) return;
        let t = map(c.compVals[0], this.threshold, 1, 0, 1);
        t = invParabola(t);

        let pts = this.getPts(c);
        let numPoints = this.minPts + ceil(t * (this.maxPts - this.minPts));

        beginShape();
        for (let i = 0; i < numPoints; i++) {
            curveVertex(...pts[i]);
            if (i == 0 || i == numPoints - 1) {
                curveVertex(...pts[i]);
            }
        }
        endShape();
    }
}

class RenderPipe9 {
    constructor() {
        this.threshold = random(0.30, 0.60);

        this.noise = new NoiseModule([15000, 15000, 0.5]);

        this.stepRes = 0.0025 * min(width, height);
        this.wobbleStrength = 0.25 * one_mm;

        this.colorMode = random(["fillRect", "fillCirc", "fillBoth", "fillNeither"]);

        this.time = 0;
        this.tDetail = 0.2;

        this.rectVertsCache = {};
        this.circVertsCache = {};


    }

    update() {
        this.time = getTime() * this.tDetail;
    }

    init(cells) {
        strokeJoin(BEVEL);
        stroke(shapeCol);
        if (this.colorMode === "fillBoth") {
            fill(shapeCol);
        }

        let wobblify = (verts, c, timeOffset = 0) => {
            return verts.map(p => {
                let p_norm = this.noise.norm(p[0], p[1]);
                let n = this.noise.n([p_norm[0], p_norm[1], this.time + timeOffset]);
                let wobble_angle = n * TAU;
                let wobble_offset = [cos(wobble_angle) * random(0.5, 1) * this.wobbleStrength, sin(wobble_angle) * random(0.5, 1) * this.wobbleStrength];
                return [p[0] + wobble_offset[0], p[1] + wobble_offset[1]];
            });
        }

        for (let c of cells) {
            let rv = this.rectVerts(c, 1), cv = this.circVerts(c, 1);
            this.rectVertsCache[c.key] = [wobblify(rv, c), wobblify(rv, c, 100)];
            this.circVertsCache[c.key] = [wobblify(cv, c), wobblify(cv, c, 100)];
        };
    }

    rectVerts(c, t) {
        let w = c.w * t;
        let h = c.h * t;

        let tl = [c.ctr[0] - w / 2, c.ctr[1] - h / 2];
        let tr = [c.ctr[0] + w / 2, c.ctr[1] - h / 2];
        let br = [c.ctr[0] + w / 2, c.ctr[1] + h / 2];
        let bl = [c.ctr[0] - w / 2, c.ctr[1] + h / 2];

        let ab_pairs = [
            [tl, tr], // top
            [tr, br], // right
            [br, bl], // bottom
            [bl, tl]  // left
        ];

        let verts = [];
        for (let pair of ab_pairs) {
            let a = pair[0];
            let b = pair[1];

            let ct = ceil(dist(...a, ...b) / this.stepRes);

            for (let i = 0; i <= ct; i++) {
                let t = i / ct;
                let p = lerpPos(a, b, t);
                verts.push(p);
            }
        }

        return verts;
    }

    circVerts(c, t) {
        let r = min(c.w, c.h) * t / 2;
        let circum = 2 * PI * r;
        let ct = ceil(circum / this.stepRes);

        let verts = [];
        for (let i = 0; i <= ct; i++) {
            let t = i / ct;
            let angle = t * TAU;
            let p = [c.x + c.w / 2 + cos(angle) * r, c.y + c.h / 2 + sin(angle) * r];
            verts.push(p);
        }
        return verts;
    }

    getScaledVerts(c, shape, t) {
        let verts;
        if (shape === "rect") {
            verts = this.rectVertsCache[c.key];
        } else if (shape === "circ") {
            verts = this.circVertsCache[c.key];
        }

        return zip(verts).map(([a, b], i) => lerpPos(c.ctr, lerpPos(a, b, sin(this.time * TAU + i)), t * random(0.98, 1.02)));
        return verts[0].map((p) => lerpPos(c.ctr, p, t * random(0.98, 1.02)));
    }

    setColorModes(shape) {
        if (this.colorMode === "fillNeither") noFill();
        else if (this.colorMode === "fillBoth") fill(shapeCol);
        else if (shape == "rect" && this.colorMode == "fillRect") fill(shapeCol);
        else if (shape == "circ" && this.colorMode == "fillCirc") fill(shapeCol);

    }

    render(c) {
        if (c.compVals[0] < this.threshold) return;
        let t = map(c.compVals[0], this.threshold, 1, 0, 1);
        t = invParabola(t);

        let shape = ((c.compVals.length > 1 && c.compVals[1] % 2 == 0) || (round(t * 8) % 2) == 0) ? "rect" : "circ";
        this.setColorModes(shape);

        let verts = this.getScaledVerts(c, shape, t);

        beginShape();
        for (let p of verts) vertex(...p);
        endShape(CLOSE);

    }
}

class RenderPipe10 {
    // Rotating cross shape
    constructor() {
        // Globals
        this.rotPhase = null;
        this.verts = getCrossVerts([0, 0], 0, 1);

        this.threshRange = [
            random(0.15, 0.30),
            random(0.75, 0.90)
        ];

        this.tCache = new CacheModule(0.02);
        this.rotCache = new CacheModule(0.10);

    }

    update() {
        this.rotPhase = getTime() * 0.25 * TAU;
    }

    init() {
        if (random() > 0.5) {
            stroke(shapeCol);
            noFill();
        } else {
            noStroke();
            fill(shapeCol);
        }
    }

    render(c) {
        let t = map(c.compVals[0], this.threshRange[0], this.threshRange[1], 0, 1, true);
        t = invParabola(t);

        this.tCache.set(c.key, t);
        t = this.tCache.get(c.key);

        if (t == 0) return;

        // let thresh = 0.25;
        // if(c.compVals[0] < thresh) return;

        // let t = map(c.compVals[0], thresh, 1.0, 0, 1, true);
        let rot;
        if (c.compVals.length > 1 && c.compVals[1] % 2 == 0) rot = t * TAU * 0.5 + this.rotPhase;
        else rot = t * TAU * -0.25 - this.rotPhase;
        this.rotCache.set(c.key, rot);
        rot = this.rotCache.get(c.key);

        let dim = cellDim * lerp(0, 2, t);
        let verts = getCrossVerts(c.ctr, rot, dim);

        // if(random() > 0.99) console.log(c.compVals, t, rot, dim);

        beginShape();
        for (let p of verts) {
            vertex(p[0], p[1]);
        }
        endShape(CLOSE);


    }
}

class RenderPipe11 {
    constructor() {
        // Globals

        this.time = null;
        this.mode = random(["vert", "horz"]);
        this.ease = random([easeInQuart, easeOutQuart, easeInOutQuart]);
        this.openFunc = random(["i", "j", "ij", "allLeft", "allRight"]); // "group"
        this.groupSize = round(random(2, 5));
        this.computeVertsFunc = this.mode === "vert" ? this.computeRectVert : this.computeRectHorz;

        this.sinAffect = random(0.15, 0.30);

        this.tCache = {};
        this.maxChange = 0.20;
    }

    init() {
        noStroke();
        fill(shapeCol);
    }

    update() {
        this.time = getTime();
    }

    computeRectHorz(pos, dims, t, openLeft) {
        let x = pos[0] + (dims[0] * (openLeft ? t : (1 - t)));
        let w = dims[0] * (openLeft ? (1 - t) : t);
        return [x, pos[1], w, dims[1]];
    }

    computeRectVert(pos, dims, t, openLeft) {
        let y = pos[1] + (dims[1] * (openLeft ? t : (1 - t)));
        let h = dims[1] * (openLeft ? (1 - t) : t);
        return [pos[0], y, dims[0], h];
    }

    render(c) {

        let t = this.ease(c.compVals[0]);
        t += map(sin(this.time / 2), -1, 1, -this.sinAffect, this.sinAffect);
        t = constrain(t, 0, 1);

        let cacheKey = `${c.i},${c.j}`;
        if (this.tCache[cacheKey]) {
            let prevT = this.tCache[cacheKey];
            let deltaT = t - prevT;
            if (abs(deltaT) > this.maxChange) {
                t = prevT + (deltaT > 0 ? this.maxChange : -this.maxChange);
            }
        }
        this.tCache[cacheKey] = t;

        let openLeft;
        if (this.openFunc === "i") {
            openLeft = c.i % 2 == 0 ? true : false;
        } else if (this.openFunc === "j") {
            openLeft = c.j % 2 == 0 ? true : false;
        } else if (this.openFunc === "ij") {
            openLeft = (c.i + c.j) % 2 == 0 ? true : false;
        } else if (this.openFunc == "group") {
            if (floor(c.i / this.groupSize) % 2 == 0) {
                openLeft = floor((c.j / this.groupSize)) % 2 == 0 ? true : false;
            }
        } else if (this.openFunc == "allLeft") {
            openLeft = true;
        } else if (this.openFunc == "allRight") {
            openLeft = false;
        }

        let [x, y, w, h] = this.computeVertsFunc([c.x, c.y], [c.w, c.h], t, openLeft);

        rect(x, y, w, h);
    }
}

class RenderPipe12 {
    constructor() {
        this.thresh = random(0.15, 0.30);
        this.halfThresh = lerp(this.thresh, 1, 0.5);
        this.ease = random([easeInQuart, easeOutQuart, easeInOutQuart]);
    }

    init() {
        if (random() < 0.5) {
            stroke(shapeCol);
            noFill();
        } else {
            noStroke();
            fill(shapeCol);
        }
    }

    update() {
        return;
    }

    render(c) {
        if (c.compVals[0] < this.thresh) return;
        let t = map(c.compVals[0], this.thresh, 1, 0, 1);

        if (c.compVals[0] < this.halfThresh) {
            t = t * 2;
            t = this.ease(t);
            let diameter = cellDim * t;
            circle(...c.ctr, diameter);
        } else {
            t = map(c.compVals[0], this.halfThresh, 1, 1, 0);
            // t = 1-t;
            let borderRadius = cellDim * t;
            rect(c.x, c.y, c.w, c.h, borderRadius);
        }
    }
}

class RenderPipe13 {
    // qql
    constructor() {
        this.threshold = random(0.15, 0.30);
        this.focused = this.threshold + 0.15;
        this.offsetNoise = new NoiseModule([15000, 15000, 0.5]);

        this.time = 0;
        this.tDetail = 0.2;

        this.numCircs = 5;

    }

    init() {
        strokeWeight(penSize / 2);
        stroke(colTrans(shapeCol, 100 / (this.numCircs - 1)));
        noFill();
        rectMode(CENTER);
    }

    update() {
        this.time = getTime() * this.tDetail;
    }

    render(c) {
        if (c.compVals[0] < this.threshold) return;

        let t = (c.compVals[0] < this.focused) ? 0 : map(c.compVals[0], this.focused, 1, 0, 1);

        let r = cellDim * lerp(0.5, 1.25, t);
        let maxCtrOffset = easeInQuart(t) * cellDim * 0.5;

        let shape = ((c.compVals.length > 1 && c.compVals[1] % 2 == 0) || (round(t * 8) % 2) == 0) ? "rect" : "circ";

        for (let i = 0; i < this.numCircs; i++) {
            // let x = c.ctr[0] + random(-1, 1) * maxCtrOffset;
            // let y = c.ctr[1] + random(-1, 1) * maxCtrOffset;
            let a = noise(c.ctr[0] * 0.05, c.ctr[1] * 0.05, this.time + (i + 1000)) * TAU;
            let x = c.ctr[0] + cos(a) * maxCtrOffset;
            let y = c.ctr[1] + sin(a) * maxCtrOffset;

            if (shape === "rect") {
                rect(x, y, r, r);
            } else {
                circle(x, y, r);
            }
        }



        // if(c.compVals.length > 1) {
        //     if(c.compVals[1] < 1) subCircs = 
        // = c.compVals.length > 1 



    }



}

class RenderPipe14 {
    constructor() {
        this.thresholdLow = random(0.15, 0.30);
        this.thresholdHigh = random(0.75, 0.90);
        this.thresholdMid = lerp(this.thresholdLow, this.thresholdHigh, random(0.30, 0.70));
        this.shapeType = random(["circle", "rect", "mode"]);
        this.shapeType = "mode"
    }

    init() {
        rectMode(CENTER);
        return;
    }

    update() {
        return;
    }

    render(c) {
        if (c.compVals[0] < this.thresholdLow || c.compVals[0] > this.thresholdHigh) return;

        let group = (this.shapeType == "mode" && c.compVals.length > 1) ? c.compVals[1] : round(c.compVals[0] * 8);

        let shapeScale = 1.0;

        stroke(shapeCol);
        fill(shapeCol);

        if (c.compVals[0] < this.thresholdMid) {
            let t = map(c.compVals[0], this.thresholdLow, this.thresholdMid, 0, 1);

            if (this.shapeType == "circle" || (this.shapeType == "mode" && group % 2 == 0)) circle(...c.ctr, cellDim * t * shapeScale);
            else rect(...c.ctr, c.w * t, c.h * t);
        } else {
            if (this.shapeType == "circle" || (this.shapeType == "mode" && group % 2 == 0)) circle(...c.ctr, cellDim);
            else rect(...c.ctr, c.w * shapeScale, c.h * shapeScale);

            let t = map(c.compVals[0], this.thresholdMid, this.thresholdHigh, 0, 1);
            let innerDiameter = cellDim * t * shapeScale;

            noStroke();
            fill(bgCol);


            if (this.shapeType == "circle" || (this.shapeType == "mode" && group % 2 == 0)) circle(...c.ctr, cellDim * t * shapeScale);
            else rect(...c.ctr, c.w * t * shapeScale, c.h * t * shapeScale);
        }
        // circle(...c.ctr, 10);

    }
}


class RenderPipe15 {
    constructor() {
        this.thresholdLow = random(0.15, 0.30);
        this.thresholdHigh = random(0.75, 0.90);

        this.shapeType = random(["circle", "rect", "mode"]);
        this.shapeType = "mode"

        this.shapeScaleNoise = new NoiseModule([15000, 15000, 0.5]);
        this.time = 0;
        this.tDetail = 0.2;
    }

    init() {
        stroke(shapeCol);
        noFill();
        rectMode(CENTER);
        return;
    }

    update() {
        this.time = getTime() * this.tDetail;
        return;
    }

    render(c) {
        if (c.compVals[0] < this.thresholdLow || c.compVals[0] > this.thresholdHigh) return;

        let group = (this.shapeType == "mode" && c.compVals.length > 1) ? c.compVals[1] : round(c.compVals[0] * 8);
        let isCircle = this.shapeType == "circle" || (this.shapeType == "mode" && group % 2 == 0);

        let t = map(c.compVals[0], this.thresholdLow, this.thresholdHigh, 0, 1);
        // t = easeInOutQuart(invParabola(t));

        let shapeScaleNorm = this.shapeScaleNoise.norm(c.ctr[0], c.ctr[1]);
        let n = this.shapeScaleNoise.n([shapeScaleNorm[0], shapeScaleNorm[1], this.time]);
        n = round(n * 10) / 10; // Quantize to 0.1 increments
        let shapeScale = lerp(1, 2.5, n);

        if (isCircle) {
            let diameter = cellDim * t * shapeScale;
            circle(...c.ctr, diameter);
        } else {
            let w = c.w * t * shapeScale;
            let h = c.h * t * shapeScale;
            rect(...c.ctr, w, h);
        }
    }
}

class RenderPipe16 {
    constructor() {
        this.thresholdLow = random(0.15, 0.30);
        this.thresholdHigh = random(0.75, 0.90);
        this.phase = 0;
        this.phaseSpeed = 0.1;

        this.ease = random([easeInQuart, easeOutQuart, easeInOutQuart]);

        this.shapeType = "arrow";
        // this.shapeType = "line";


        this.arrowLength = cellDim * 0.75;
        this.arrowWidth = cellDim * 0.20;

        this.angleCache = new CacheModule(PI / 6);
        this.scaleCache = new CacheModule(0.15);

    }

    init() {
        stroke(shapeCol);
        // fill(shapeCol);
        // noFill();
    }

    update() {
        this.phase = getTime() * this.phaseSpeed * TWO_PI;
        return;
    }

    arrow(t = 0.66) {
        // Rect with a triangle on the top
        let len = this.arrowLength;
        let wid = this.arrowWidth;
        let tipStart = -len * t;
        beginShape();
        vertex(-wid / 2, 0);
        vertex(wid / 2, 0);
        vertex(wid / 2, tipStart);
        vertex(wid, tipStart);
        vertex(0, -len);
        vertex(-wid, tipStart);
        vertex(-wid / 2, tipStart);
        endShape(CLOSE);
    }

    line(c, a, sc) {
        let r = (this.arrowLength / 2) * sc;
        let start = [c.ctr[0] - cos(a) * r, c.ctr[1] - sin(a) * r];
        let end = [c.ctr[0] + cos(a) * r, c.ctr[1] + sin(a) * r];
        line(...start, ...end);
    }

    render(c) {
        let t, a;
        if (c.compVals[0] < this.thresholdLow || c.compVals[0] > this.thresholdHigh) {
            if (!this.angleCache.has(c.key)) return;
            t = 0;
            a = this.angleCache.get(c.key) || 0;
        } else {
            t = this.ease(map(c.compVals[0], this.thresholdLow, this.thresholdHigh, 0, 1));
            this.angleCache.set(c.key, t * TAU + this.phase);
            a = this.angleCache.get(c.key);
        }

        let s = lerp(0.1, 1.5, t);
        if (s == 0) return;
        this.scaleCache.set(c.key, s);

        (c.compVals.length > 1 && c.compVals[1] % 2 == 0) ? fill(shapeCol) : noFill();

        push();
        translate(c.ctr[0], c.ctr[1]);
        rotate(a);
        scale(this.scaleCache.get(c.key));
        let sc = this.scaleCache.get(c.key);
        if (this.shapeType == "arrow") this.arrow();
        else this.line(c, a, sc);
        pop();
    }
}

class RenderPipe17 {
    constructor() {
        this.thresholdLow = random(0.15, 0.30);
        this.thresholdHigh = random(0.75, 0.90);
        // this.string = "3 0 0";
        this.string = "+ # - * @";
        // this.string = "1023"
    }

    init() {
        textAlign(CENTER);
        textSize(cellDim);
        textFont('Courier New');
        stroke(shapeCol);
        fill(shapeCol);
        // noLoop();
    }

    update() {
        return;
    }

    render(c) {
        let t = map(c.compVals[0], this.thresholdLow, this.thresholdHigh, 0, 1);
        t = constrain(t, 0, 1);
        let character = this.string.charAt(floor(t * this.string.length));
        if (character === " ") return;

        let g = ((c.compVals.length > 1) ? c.compVals[1] : round(t * 8)) % 2 == 0;

        fill(shapeCol);
        stroke(shapeCol);
        if (g) {
            rect(c.x, c.y, c.w, c.h);
            stroke(bgCol);
            fill(bgCol);
        }
        // textWeight(t * 500);
        // stroke('red')
        text(character, c.ctr[0], c.ctr[1] + cellDim / 3);


        // debug
        // stroke('red');
        // noFill();
        // rect(c.x, c.y, c.w, c.h);
    }

}


class RenderPipe18 {
    // clock
    constructor() {
        this.threshLow = random(0.15, 0.30);
        this.threshHigh = random(0.75, 0.90);
        this.timeCache = new CacheModule(0.01);
    }

    init() {
        stroke(shapeCol);
        noFill();
    }

    update() {
        return;
    }

    render(c) {
        if (c.compVals[0] < this.threshLow || c.compVals[0] > this.threshHigh) return;

        let t = map(c.compVals[0], this.threshLow, this.threshHigh, 0, 1);
        t = constrain(t, 0, 1);
        let group = (c.compVals.length > 1) ? c.compVals[1] : round(t * 8);
        this.timeCache.set(c.key, t);
        t = this.timeCache.get(c.key);

        let hour = floor(t * 12);
        let minute = floor((t * 12 - hour) * 60);

        let hourAngle = map(hour + minute / 60, 0, 12, -HALF_PI, TAU - HALF_PI);
        let minuteAngle = map(minute, 0, 60, -HALF_PI, TAU - HALF_PI);

        let hourLength = cellDim * 0.25;
        let minuteLength = cellDim * 0.4;

        let hourX = c.ctr[0] + cos(hourAngle) * hourLength;
        let hourY = c.ctr[1] + sin(hourAngle) * hourLength;

        let minuteX = c.ctr[0] + cos(minuteAngle) * minuteLength;
        let minuteY = c.ctr[1] + sin(minuteAngle) * minuteLength;


        if (group % 2 == 0) {
            noFill();
            stroke(shapeCol);
            circle(...c.ctr, cellDim * 0.1);
            circle(...c.ctr, cellDim * 1);


            line(c.ctr[0], c.ctr[1], hourX, hourY);
            line(c.ctr[0], c.ctr[1], minuteX, minuteY);
        } else {
            fill(shapeCol);
            stroke(bgCol);
            circle(...c.ctr, cellDim * 0.1);
            circle(...c.ctr, cellDim * 1);
            line(c.ctr[0], c.ctr[1], hourX, hourY);
            line(c.ctr[0], c.ctr[1], minuteX, minuteY);
        }


    }
}

class RenderPipe19 {
    constructor() {
        this.clusterModule = random([
            new ClusterModule(2, [0.3, 0.4], false),
            // new ClusterModule(4, [0.1, 0.3], true)
        ]);
        this.centerThreshold = 0.025 * this.clusterModule.maxClusterSize;
        return;
    }

    update() {
        return;
    }

    init() {
        stroke(shapeCol);
        strokeWeight(penSize * 2);
        strokeCap(PROJECT);
        noFill();
    }

    render(c) {
        let [distance, idx, cluster] = this.clusterModule.nearestClusterSigned(c.compVals[0]);
        if (idx < 0 || !cluster) return;

        let horz = idx % 2 == 0;

        let fadeRange = max(cluster.size / 2, this.centerThreshold);
        let absDist = abs(distance);
        if (absDist > fadeRange) return;

        let nearCenter = absDist <= this.centerThreshold;
        let density = nearCenter ? 1 : map(absDist, this.centerThreshold, fadeRange, 1, 0, true);

        let maxLines = max(1, ceil((horz ? c.h : c.w) / (penSize * 1.2)));
        let ctLines = max(1, round(maxLines * density));
        if (nearCenter) ctLines = maxLines;

        let sideA = distance <= 0;
        for (let i = 0; i < ctLines; i++) {
            let slot = sideA ? i : (maxLines - 1 - i);
            let axisT = maxLines <= 1 ? 0.5 : slot / (maxLines - 1);

            if (horz) {
                let y = c.y + axisT * c.h;
                line(c.x, y, c.x + c.w, y);
            } else {
                let x = c.x + axisT * c.w;
                line(x, c.y, x, c.y + c.h);
            }
        }
    }
}

class RenderPipe20 {
    constructor() {
        this.threshRange = [
            random(0.15, 0.25),
            random(0.75, 0.85)
        ]
        this.angleCache = new CacheModule(PI / 6);
        this.clusterModule = new ClusterModule(2, [0.3, 0.4], false);
        this.shapeCache = new CacheModule(0.15);
        this.fadeCache = new CacheModule(0.05);
        this.aOffset = random() * TAU;
    }

    update() {
        return;
    }

    init() {
        stroke(shapeCol);
        strokeWeight(penSize * 1.25);
        rectMode(CENTER);
        noFill();
    }

    render(c) {
        if (c.compVals[0] < this.threshRange[0] || c.compVals[0] > this.threshRange[1]) {
            this.fadeCache.set(c.key, 0);
            // if(this.fadeCache.get(c.key) <= 0) return;
        } else {
            this.fadeCache.set(c.key, 1);
        }

        this.angleCache.set(c.key, c.compVals[0] * TAU + this.aOffset);
        let a = this.angleCache.get(c.key);

        let [distance, idx, cluster] = this.clusterModule.nearestClusterSigned(c.compVals[0]);
        // distance = invParabola(distance);
        this.shapeCache.set(c.key, map(abs(distance), 0, cluster.size / 2, 1, 0.25, true));

        let offX = cos(a) * cellDim * 0.4;
        let offY = sin(a) * cellDim * 0.4;

        let s = this.shapeCache.get(c.key);
        let f = this.fadeCache.get(c.key);
        if (f <= 0) return;

        let pos = [
            c.ctr[0] + offX,
            c.ctr[1] + offY
        ];
        let dims = [
            c.w * s * f,
            c.h * s * f
        ];
        let r = (idx % 2 == 0) ? 0 : s;

        if (c.i % 2 == 0 && c.j % 2 == 0) {
            fill(shapeCol);
            noStroke();
        } else {
            noFill();
            stroke(shapeCol);
        }

        rect(...pos, ...dims, r);




    }
}

class RenderPipe21 {
    constructor() {
        this.threshRange = [
            random(0.15, 0.25),
            random(0.75, 0.85)
        ];

        let n = 4

        this.hatchLines = [];
        this.thresholdSpacing = 1 / n;
        for (let i = 0; i < n; i++) {
            this.hatchLines.push({
                angle: i * PI / n,
                threshold: i / n
            });
        }

        this.peak = 0.9;
        this.tCache = new CacheModule(0.025);
    }

    init() {
        noFill();
        stroke(shapeCol);
        strokeWeight(penSize * 1.00);
    }

    update() {
        return;
    }

    render(c) {
        if (c.compVals[0] < this.threshRange[0] || c.compVals[0] > this.threshRange[1]) {
            this.tCache.set(c.key, 0);
            // return;
        }

        let t = map(c.compVals[0], this.threshRange[0], this.threshRange[1], 0, 1);
        t = constrain(t, 0, 1);
        t = invParabola(t);
        // t = easeOutQuart(t);
        this.tCache.set(c.key, t);

        t = this.tCache.get(c.key);

        // if(t < this.peak) {
        //     t = map(t, 0, this.peak, 0, 1, true);
        // } else {
        //     t = 1
        // }



        let sizeFactor = 1;

        for (let hatchLine of this.hatchLines) {
            if (t <= hatchLine.threshold) continue;

            let sub_t = map(t, hatchLine.threshold, hatchLine.threshold + this.thresholdSpacing, 0, 1, true);
            let shortenW = c.w * sizeFactor * sub_t;
            let shortenH = c.h * sizeFactor * sub_t;

            let dx = cos(hatchLine.angle) * shortenW / 2;
            let dy = sin(hatchLine.angle) * shortenH / 2;
            line(c.x - dx, c.y - dy, c.x + dx, c.y + dy);
        }


    }

}


class RenderPipe22 {
    constructor() {
        this.threshRange = [
            random(0.15, 0.25),
            random(0.75, 0.85)
        ];

        this.tCache = new CacheModule(0.025);
        this.angleOffset = random() * TAU;

        this.fillOpacityCache = new CacheModule(0.025);

        this.tEasing = random([easeInQuart, easeOutQuart, easeInOutQuart]);

        this.compVal2Mult = round(random(5, 10));
    }

    init() {
        // stroke(shapeCol);
        // strokeWeight(penSize * 1.00);
        noStroke();
        noFill();
        rectMode(CENTER);
    }

    update() {
        this.angleOffset = getTime() * 0.25 * TAU;
        return;
    }

    render(c) {
        // if(c.compVals[0] < this.threshRange[0] || c.compVals[0] > this.threshRange[1])  {
        //     this.tCache.set(c.key, 0);
        //     // return;
        // }

        let t = map(c.compVals[0], this.threshRange[0], this.threshRange[1], 0, 1);
        let t2 = c.compVals.length > 1 ? c.compVals[1] : round(t * this.compVal2Mult);

        t = constrain(t, 0, 1);

        if (t2 % 2 == 0) t = 1 - t;

        t = invParabola(t);

        this.tCache.set(c.key, t);

        t = this.tCache.get(c.key);
        t = this.tEasing(t);

        if (t == 0) return;

        let a = t * TAU + this.angleOffset;

        let offset = (cellDim * 0.5);
        let pos = [
            c.ctr[0] + cos(a) * offset,
            c.ctr[1] + sin(a) * offset
        ];

        let fillOpacity = t2 % 2 == 0 ? 1.0 : 0.0;
        this.fillOpacityCache.set(c.key, fillOpacity);

        fill(colTrans(shapeCol, round(255 * this.fillOpacityCache.get(c.key))));


        let dim = cellDim * (0.1 + 0.91 * t);
        if (c.i % 2 == 0 || c.j % 2 == 0) {
            rect(...pos, dim, dim);
        } else {
            circle(...pos, dim);
        }

        // if(t2 % 3 == 0) {
        //     rect(...pos, cellDim * (0.1 + 0.5 * t), cellDim * (0.1 + 0.5 * t));
        // } else circle(...pos, cellDim * (0.1 + 0.5 * t));





    }
}

let RENDER_PIPES = [
    RenderPipe1,
    RenderPipe2,
    RenderPipe3,
    RenderPipe4,
    RenderPipe5,
    RenderPipe6,
    RenderPipe7,
    RenderPipe8,
    RenderPipe9,
    RenderPipe10,
    RenderPipe11,
    RenderPipe12,
    RenderPipe13,
    RenderPipe14,
    RenderPipe15,
    RenderPipe16,
    RenderPipe17,
    RenderPipe18,
    RenderPipe19,
    RenderPipe20,
    RenderPipe21,
    RenderPipe22
];

// Render modules
class LinesRenderModule {
    constructor(dir = null) {
        this.dir = dir == null ? random(['horz', 'vert']) : dir;
        this.maxCt = this.dir == 'horz' ? cellH / penSize : cellW / penSize;
        this.smooth = true; // Original is false
        this.smoothLineDist = (1 / this.maxCt);
    }

    tsOriginal(c, t) {
        let ctLines = round(this.maxCt * t);
        let ts = [];
        for (let i = 0; i < ctLines; i++) {
            let t = i / ctLines;
            ts.push(t);
        }
        return ts;
    }

    tsSmooth(c, t) {
        let ts = [];
        while (t >= 0) {
            ts.push(t);
            t -= this.smoothLineDist;
        }
        return ts;
    }

    render(c, t) {
        let ts;
        if (!this.smooth) ts = this.tsOriginal(c, t);
        else ts = this.tsSmooth(c, t);

        for (let t of ts) {
            if (this.dir == 'horz') {
                let y = c.y + t * c.h;
                line(c.x, y, c.x + c.w, y);
            } else {
                let x = c.x + t * c.w;
                line(x, c.y, x, c.y + c.h);
            }
        }

    }
}


class ClusterModule {
    constructor(nClusters = 2, clusterSizeRange = [0.1, 0.3], allowOverlap = false) {
        this.nClusters = nClusters;
        this.clusterSizeRange = clusterSizeRange;
        this.allowOverlap = allowOverlap;

        this.clusters = [];
        this.maxClusterSize = 0;
        while (this.clusters.length < nClusters) {
            for (let i = 0; i < nClusters; i++) {
                let attempts = 5;
                let cluster = null;
                while (attempts > 0) {
                    let clusterSize = random(...clusterSizeRange);
                    let clusterCenter = random(clusterSize / 2, 1 - clusterSize / 2);

                    if (this.allowOverlap) {
                        cluster = { center: clusterCenter, size: clusterSize };
                        break;
                    }

                    let overlap = false;
                    for (let j = 0; j < this.clusters.length; j++) {
                        let otherCluster = this.clusters[j];
                        let dist = abs(clusterCenter - otherCluster.center);
                        if (dist < (clusterSize + otherCluster.size) / 2) {
                            overlap = true;
                            break;
                        }
                    }
                    if (!overlap) {
                        cluster = { center: clusterCenter, size: clusterSize };
                        break;
                    }
                    attempts--;
                }
                if (cluster) {
                    this.clusters.push(cluster);
                    if (cluster.size > this.maxClusterSize) {
                        this.maxClusterSize = cluster.size;
                    }
                }
            }
            if (this.clusters.length < nClusters) {
                // If we couldn't create enough clusters, try again
                this.clusters = [];
                clusterSizeRange[0] *= 0.9; // Reduce cluster size range to make it easier to fit
                clusterSizeRange[1] *= 0.9;
            }
        }
    }

    nearestCluster(t) {
        let clusterValues = this.clusters.map(cluster => {
            let distToCenter = abs(t - cluster.center);
            if (distToCenter > cluster.size / 2) return 0;
            else return 1 - (distToCenter / (cluster.size / 2));
        });

        let maxVal = max(clusterValues);
        let maxIndex = clusterValues.indexOf(maxVal);

        return [maxVal, maxIndex];
    }

    nearestClusterSigned(t) {
        if (this.clusters.length === 0) return [0, -1, null];

        let signedDists = this.clusters.map(cluster => t - cluster.center);
        let absDists = signedDists.map(v => abs(v));

        let minDist = min(absDists);
        let minIndex = absDists.indexOf(minDist);

        return [signedDists[minIndex], minIndex, this.clusters[minIndex]];
    }
}

class CacheModule {
    // Stores and retrieves values based on a key with an optional rate of change limit.
    constructor(rateLimit = null) {
        this.cache = {};
        this.rateLimit = rateLimit;
    }

    get(key) {
        if (this.cache[key]) {
            return this.cache[key];
        }
        return null;
    }

    set(key, value) {
        if (!this.cache[key] || !this.rateLimit) {
            this.cache[key] = value;
        } else if (this.rateLimit) {
            let prevValue = this.get(key);
            let delta = value - prevValue;
            if (abs(delta) > this.rateLimit) {
                value = prevValue + (delta > 0 ? this.rateLimit : -this.rateLimit);
            }
            this.cache[key] = value;
        }
    }

    has(key) {
        return this.cache.hasOwnProperty(key);
    }
}

// Helper functions for rendering shapes

function solidRect(x, y, w, h, col) {
    stroke(col);
    fill(col);
    rect(x, y, w, h);
}

function outlineCirc(x, y, r, col) {
    stroke(col);
    noFill();
    ellipse(x, y, r * 2, r * 2);
}

function getRectCorners(w, h, rot = 0, center = [0, 0]) {
    let hw = w / 2;
    let hh = h / 2;
    let corners = [
        [-hw, -hh],
        [hw, -hh],
        [hw, hh],
        [-hw, hh]
    ];
    if (rot != 0) {
        let cosR = cos(rot);
        let sinR = sin(rot);
        for (let c of corners) {
            let x = c[0] * cosR - c[1] * sinR;
            let y = c[0] * sinR + c[1] * cosR;
            c[0] = x + center[0];
            c[1] = y + center[1];
        }
    } else {
        for (let c of corners) {
            c[0] += center[0];
            c[1] += center[1];
        }
    }
    return corners;
}

function getCrossVerts(pos, rot, dim) {
    let halfDim = dim / 2;
    let corners1 = getRectCorners(dim, dim / 4, rot, pos);
    let corners2 = getRectCorners(dim / 4, dim, rot, pos);

    let intersectCorners = getRectCorners(dim / 4, dim / 4, rot, pos);

    return [corners1[1], corners1[2], intersectCorners[2], corners2[2], corners2[3], intersectCorners[3], corners1[3], corners1[0], intersectCorners[0], corners2[0], corners2[1], intersectCorners[1]];
}
