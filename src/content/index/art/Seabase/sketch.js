// Originally drawn on a square canvas; the composition now spans the full window
// (structures inset by an eighth of the shorter side, bubbles scaled to the area).
let e;

let options = {
    density: 1,
    nScale: 0.02,
}

let envPalette = {};
let structPalette = {};

function setup() {
    let cnv = createCanvas(window.innerWidth, window.innerHeight);
    cnv.parent("canvas_container");

    dim = min(width, height);
    e = dim/8;

    let reset_button = document.getElementById("reset-button");
    reset_button.onclick = regenerate;

    noLoop();
    regenerate();
}

function regenerate() {
    clear();

    envPalette.bubbles = [seaCol(), seaCol(), seaCol()];

    structPalette.buildings = [color(60), color(70), color(80), color(90)];
    structPalette.accents = [color('red'), color('blue')];
    structPalette.supports = [color(20), color(30), color(40), color(50)];
    structPalette.windows = [color(220), color(236, 227, 161), color(241, 239, 245)];

    envPalette.sea = seaCol();
    envPalette.sky = skyCol();

    background(envPalette.sea);
    setGradient(0, 0, width, dim/4, envPalette.sky, envPalette.sea, "Y");

    noStroke();

    let bubbleClusters = round(10 * (width * height) / (dim * dim));
    for(let i = 0; i < bubbleClusters; i++) {
        bubbleCluster([random(width), random(height)]);
    }

    if (random() < 0.25) {
        /* TWO TOWERS */
        let left = new Structure(6, [e, e], [width/2 - e, height - e]);
        left.generate();
        left.render();

        let right = new Structure(6, [width/2 + e, e], [width - e, height - e]);
        right.generate();
        right.render();
    } else {
        let s = new Structure(8, [e, e], [width - e, height - e]);
        s.generate();
        s.render();
    }
}

function draw() {}

class Building {
    constructor(position, w, h) {
        this.position = position;
        this.w = w;
        this.h = h;
        this.tl = [position[0]-(w/2),position[1]-(h/2)];
        this.br = [position[0]+(w/2),position[1]+(h/2)];
        this.rStrength = random(0.25, 0.75);
        this.r = this.rStrength*(min(dist(this.tl[0], this.tl[1], this.br[0], this.tl[1]), dist(this.tl[0], this.tl[1], this.tl[0], this.br[1]))/2);
        this.pts = rectPts(this.tl, this.br, this.rStrength);
        this.roof = [[this.tl[0]+this.r, this.tl[1]], [this.br[0]-this.r, this.tl[1]]];
        this.floor = [[this.tl[0]+this.r, this.br[1]], [this.br[0]-this.r, this.br[1]]];
        this.leftWall = [[this.tl[0], this.tl[1]+this.r], [this.tl[0], this.br[1]-this.r]];
        this.rightWall = [[this.br[0], this.tl[1]+this.r], [this.br[0], this.br[1]-this.r]];

        this.color = random(structPalette.buildings);
        this.roofCol = random([random(structPalette.buildings), random(structPalette.supports)]);
        this.accent = random(structPalette.accents);
        this.type = random(['default', 'flatroof', 'sandwich', 'carve']);
    }

    supports() {
        push();
        noStroke();
        fill(envPalette.sea);
        rect(this.floor[0][0], this.floor[0][1]-5, this.floor[1][0]-this.floor[0][0], height-this.floor[0][1]+5)
        noFill();
        stroke(random(structPalette.supports))

        lineBuilder(linePts(this.floor[0], [this.floor[0][0], height]));
        lineBuilder(linePts(this.floor[1], [this.floor[1][0], height]));

        lineBuilder(linePts(this.floor[0], [this.floor[1][0], height]));
        lineBuilder(linePts(this.floor[1], [this.floor[0][0], height]));

        pop();
    }

    render() {
        push();
        fill(this.color);
        lineBuilder(this.pts);
        pop();

        if(this.type == 'flatroof' || this.type == 'sandwich') {
            let roofPts = rectPts([this.tl[0]-(this.w*0.1), this.tl[1]-(this.h*0.1)], [this.br[0]+(this.w*0.1), this.tl[1]+(this.h*0.1)], random());
            fill(this.roofCol)
            lineBuilder(roofPts);
        }
        if(this.type == 'sandwich') {
            let floorPts = rectPts([this.tl[0]-(this.w*0.1), this.br[1]-(this.h*0.1)], [this.br[0]+(this.w*0.1), this.br[1]+(this.h*0.1)], random());
            fill(this.roofCol)
            lineBuilder(floorPts);
        }

        this.windows()
    }

    windows() {
        push();
        this.windowsCol = random(structPalette.windows);
        noStroke();
        fill(this.windowsCol)

        let cols = this.w/round(random(5, 15));
        let rows = round(random(1, 4));

        let xStep = ((this.w/cols)*random(0.3, 0.7))/2;
        let yStep = ((this.h/rows)*random(0.3, 0.7))/2;

        let rounding = random();

        for(let i = 0; i < cols; i++) {
            for(let j = 0; j < rows; j++) {
                let x = map(i, -1, cols+0.5, this.tl[0], this.br[0]);
                let y = map(j, -1, rows, this.br[1], this.tl[1]);

                let pts = rectPts([x-xStep, y-yStep], [x+xStep, y+yStep], rounding);
                lineBuilder(pts);
            }
        }
        pop();
    }
}

class Path {
    constructor(b1, b2) {
        this.b1 = b1;
        this.b2 = b2;
        this.p1 = b1.position;
        this.p2 = b2.position;
        this.xRange = [this.p1[0], this.p2[0]];
        this.yRange = [this.p1[1], this.p2[1]];

        this.width = this.xRange[1]-this.xRange[0];
        this.height = this.yRange[1]-this.yRange[0];

        this.col = random(structPalette.buildings);
    }

    render() {
        let breakAmt = random();

        let yMid = this.yRange[0] + this.height*breakAmt;

        let mid1 = [this.xRange[0], yMid];
        let mid2 = [this.xRange[1], yMid];

        // vertical and horizontal path widths
        let wallRanges = [dist(...this.b1.leftWall[0], ...this.b1.leftWall[1]), dist(...this.b2.leftWall[0], ...this.b2.leftWall[1])];
        let hw = min(wallRanges)*0.8;
        let vw = 0.8*hw;

        push();
        noStroke();
        fill(this.col);

        lineBuilder(rectPts([this.p1[0]-(vw/2), this.p1[1]], [mid1[0]+(vw/2), mid1[1]], 0));
        lineBuilder(rectPts([mid2[0]-(vw/2), mid2[1]], [this.p2[0]+(vw/2), this.p2[1]]));
        lineBuilder(rectPts([mid1[0]-(vw/2), mid1[1]-(hw/2)], [mid2[0]+(vw/2), mid2[1]+(hw/2)]));

        pop();
    }
}

class Structure {
    constructor(z, tl, br) {
        this.buildings = [];
        this.paths = [];
        this.z = z;
        this.tl = tl;
        this.br = br;
        this.xRange = [tl[0], br[0]];
        this.yRange = [tl[1], br[1]];
        this.width = this.xRange[1]-this.xRange[0];
        this.height = this.yRange[1]-this.yRange[0];
    }

    addBuilding(building) {
        if(this.buildings.length > 0) {
            let nearest = undefined;
            this.buildings.forEach(b => {
                if(nearest == undefined || dist(...building.position, ...b.position) < dist(...building.position, ...nearest.position)) {
                    nearest = b;
                }
            });

            this.paths.push(new Path(building, nearest));
        }

        this.buildings.push(building);
    }

    generate() {
        this.floorCount = max(1, round(random(3, 5)*(1 + (this.z**2)/10)));

        this.heightRange = [(this.height/(this.floorCount/1.5)), (this.height/this.floorCount)];

        for(let i = 0; i < this.floorCount; i++) {
            let y = map(i, -1, this.floorCount+1, this.yRange[0], this.yRange[1]);
            let count = floor(random(1, this.floorCount));
            for(let j = 0; j < count; j++) {
                let x = random(...this.xRange);
                let bw = random(this.width/10, min(abs(x-this.xRange[0]), abs(x-this.xRange[1])));
                let bh = random(...this.heightRange)/2;

                this.addBuilding(new Building([x, y], bw, bh));
            }
        }
    }

    render() {
        this.buildings.forEach(b => b.supports());
        this.paths.forEach(p => p.render());
        this.buildings.forEach(b => b.render());
    }
}

function lineBuilder(points = []) {
    beginShape();
    points.forEach(p => {
        curveVertex(...p);
    })
    endShape(CLOSE);
}

function bubbleCluster(pos, count=round(random(5, 20))) {
    push();
    fill(random(envPalette.bubbles));
    noStroke();

    let lastnScale = options.nScale;
    options.nScale = 0.05;

    for(let i = 0; i < count; i++) {
        let x = randomGaussian(pos[0], e/3);
        let y = randomGaussian(pos[1], e/2);
        let r = random(3, 15)
        lineBuilder(rectPts([x-r, y-r], [x+r, y+r], 1));
    }

    options.nScale = lastnScale;

    pop();
}

function rectPts(tl, br, roundStrength = 0) {
    let top = tl[1];
    let bottom = br[1];
    let left = tl[0];
    let right = br[0];

    let r = roundStrength*(min(dist(left, top, right, top), dist(left, top, left, bottom))/2);
    let pts = [];

    let sides = [];
    sides.push(linePts([right-r, bottom], [left+r, bottom]));
    sides.push(linePts([left, bottom-r], [left, top+r]));
    sides.push(linePts([left+r, top], [right-r, top]));
    sides.push(linePts([right, top+r], [right, bottom-r]));

    let corners = [];
    if(roundStrength>0) {
        corners.push(circlePts([right-r, bottom-r], r, 0, PI/2));
        corners.push(circlePts([left+r,  bottom-r], r, PI/2,     PI));
        corners.push(circlePts([left+r,  top+r],    r, PI,   3*PI/2));
        corners.push(circlePts([right-r, top+r],    r, 3*PI/2, 2*PI));
    }

    for(let i = 0; i < 4; i++) {
        if(roundStrength>0) {
            pts = pts.concat(corners[i]);
        }
        pts = pts.concat(sides[i])
    }

    return pts;
}

function circlePts(pt, r, start = 0, end = 2*PI) {
    let circumference = 2*PI*r;
    let amount = (end-start)/(2*PI);
    let count = (circumference*amount)/options.density;

    let pts = []

    for(let i = 0; i <= count; i++) {
        let t = i/count;
        let a = lerp(start, end, t);

        let x = pt[0] + r*cos(a);
        let y = pt[1] + r*sin(a);

        pts.push(noisePt(x, y, 1))
    }
    return pts;
}

function linePts(p1, p2) {
    let count = dist(...p1, ...p2)/options.density;
    let pts = [];

    for(let i = 0; i <= count; i++) {
        let t = i/count;

        let x = lerp(p1[0], p2[0], t);
        let y = lerp(p1[1], p2[1], t);

        pts.push(noisePt(x, y));
    }

    return pts;
}

function seaCol() {
    push();
    colorMode(HSB);
    let bgCol = color(lerp(175, 300, randomGaussian(0.5, 0.1)), random(0.5,1)*100, random(0.5,1)*100)
    pop();
    return bgCol;
}

function skyCol() {
    push();
    colorMode(HSB);
    let sky = color(lerp(100, 320, randomGaussian(0.5, 0.1)), random(0.5,1)*100, random(0.5,1)*100)
    pop();
    return sky;
}

function noisePt(x, y, strength = 1) {
    let n = noise(x*options.nScale, y*options.nScale);
    let a = lerp(0, 2*PI, n);
    return [x+cos(a)*strength, y+sin(a)*strength];
}

// from p5js Linear Gradient example
function setGradient(x, y, w, h, c1, c2, axis) {
    push();
    noFill();

    if (axis === "Y") {
        // Top to bottom gradient
        for (let i = y; i <= y + h; i++) {
            let inter = map(i, y, y + h, 0, 1);
            let c = lerpColor(c1, c2, inter);
            stroke(c);
            line(x, i, x + w, i);
        }
    } else if (axis === "X") {
        // Left to right gradient
        for (let i = x; i <= x + w; i++) {
            let inter = map(i, x, x + w, 0, 1);
            let c = lerpColor(c1, c2, inter);
            stroke(c);
            line(i, y, i, y + h);
        }
    }
    pop();
}
