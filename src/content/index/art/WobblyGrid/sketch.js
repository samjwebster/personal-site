let nscale = 0.008;
let z = 0;

function setup() {
    let cnv = createCanvas(window.innerWidth, window.innerHeight);
    cnv.parent("canvas_container");

    dim = min(width, height);

    let reset_button = document.getElementById("reset-button");
    reset_button.onclick = regenerate;

    noLoop();
    regenerate();
}

function regenerate() {
    // Everything is driven by noise, so a new noise seed is a new grid
    let seed = random(99999);
    randomSeed(seed);
    noiseSeed(seed);
    noiseDetail(8, 0.65);

    clear();
    background(0);

    // Builds and draws itself (cells recurse into nested patterns)
    new PatternManager([2, 5], -1, [0, 0], [width, height]);
}

function draw() {}

class PatternManager {
    constructor(gridRange = [2, 40], depth = 0, top_left = [0, 0], bottom_right = [width, height]) {
        this.top_left = top_left;
        this.x1 = top_left[0];
        this.y1 = top_left[1];

        this.bottom_right = bottom_right;
        this.x2 = bottom_right[0];
        this.y2 = bottom_right[1];

        this.width = abs(this.x2 - this.x1)
        this.height = abs(this.y2 - this.y1)

        this.center = [(this.x1 + this.x2)/2, (this.y1 + this.y2)/2,];
        this.nVal = noise(this.x1*nscale, this.y1*nscale, z);

        this.depth = depth + 1;

        this.gridRange = gridRange;
        this.count = round(lerp(gridRange[0], gridRange[1], this.nVal));

        this.method = noise(this.center[0]*nscale, this.y2*nscale)

        if(random() < 0.5) {
            this.type = 'ROW'
            this.rows = gen_rows(this, "rows");
        } else {
            this.type = 'COL'
            this.columns = gen_columns(this, "columns");
        }

        this.draw()
    }

    draw() {
        if(this.type == 'COL') {
            this.columns.forEach(c => c.draw());
        } else if (this.type == 'ROW') {
            this.rows.forEach(r => r.draw());
        }
    }
}

class Column {
    constructor(top_left, bottom_right, parent) {
        this.top_left = top_left;
        this.bottom_right = bottom_right;
        this.parent = parent;

        this.x1 = top_left[0];
        this.y1 = top_left[1];
        this.x2 = bottom_right[0];
        this.y2 = bottom_right[1];
        this.width = abs(this.x2 - this.x1);
        this.height = abs(this.y2 - this.y1);
        this.center = [(this.x1 + this.x2)/2, (this.y1 + this.y2)/2,];
        this.nVal = noise(this.center[0]*nscale, this.center[1]*nscale, z);

        this.depth = parent.depth;
        this.method = noise(this.center[0]*nscale, this.y2*nscale);
        this.count = round(lerp(parent.gridRange[0], parent.gridRange[1], this.nVal));

        this.cells = gen_rows(this, "cells");
    }

    draw() {
        this.cells.forEach(cell => cell.draw());
    }
}

class Row {
    constructor(top_left, bottom_right, parent) {
        this.top_left = top_left;
        this.bottom_right = bottom_right;
        this.parent = parent;

        this.x1 = top_left[0];
        this.y1 = top_left[1];
        this.x2 = bottom_right[0];
        this.y2 = bottom_right[1];
        this.width = abs(this.x2 - this.x1);
        this.height = abs(this.y2 - this.y1);
        this.center = [(this.x1 + this.x2)/2, (this.y1 + this.y2)/2,];
        this.nVal = noise(this.center[0]*nscale, this.center[1]*nscale, z);

        this.depth = parent.depth;
        this.method = noise(this.center[0]*nscale, this.y2*nscale)
        this.count = round(lerp(parent.gridRange[0], parent.gridRange[1], this.nVal));

        this.cells = gen_columns(this, "cells");
    }

    draw() {
        this.cells.forEach(cell => cell.draw());
    }
}

function gen_rows(parent, type) {
    let count = parent.count;
    let method = parent.method;
    let [x1, y1] = parent.top_left;
    let [x2, y2] = parent.bottom_right;

    let noises = []
    for(let i = 0; i < count; i++) {
        let y = map(i, -1, count, y1, y2);
        noises.push(noiseMethods(x1, y, method));
    }

    let total = noises.reduce((partial, n) => partial + n, 0);
    let percents = noises.map(n => n/total);

    let rows = []
    let percent = 0

    let currHeight = abs(y2-y1);
    for(let i = 0; i < count; i++) {
        let y1a, y2a;
        if(i == 0) {
            y1a = y1
        } else {
            y1a = rows[i-1].y2
        }
        if(i == count-1) {
            y2a = y2
        } else {
            percent += percents[i]
            y2a = y1 + percent * currHeight;
        }

        let tl = [round(x1), round(y1a)];
        let br = [round(x2), round(y2a)];

        if(type == "rows") {
            rows.push(new Row(tl, br, parent))
        } else if (type == "cells") {
            rows.push(new Cell(tl, br, parent))
        }
    }

    return rows;
}

function gen_columns(parent, type) {
    let count = parent.count;
    let method = parent.method;
    let [x1, y1] = parent.top_left;
    let [x2, y2] = parent.bottom_right;

    let noises = [];
    for(let i = 0; i < count; i++) {
        let x = map(i, -1, count, x1, x2);
        noises.push(noiseMethods(x, y1, method));
    }

    let total = noises.reduce((partial, n) => partial + n, 0);
    let percents = noises.map(n => n/total);

    let columns = [];
    let percent = 0;
    let currWidth = abs(x2-x1);
    for(let i = 0; i < count; i++) {
        let x1a, x2a;
        if(i == 0) {
            x1a = x1;
        } else {
            x1a = columns[i-1].x2;
        }
        if(i == count-1) {
            x2a = x2;
        } else {
            percent += percents[i];
            x2a = x1 + percent * currWidth;
        }

        let tl = [round(x1a), round(y1)];
        let br = [round(x2a), round(y2)];

        if(type == "columns") {
            columns.push(new Column(tl, br, parent));
        } else if (type == "cells") {
            columns.push(new Cell(tl, br, parent));
        }
    }

    return columns;
}

function noiseMethods(x, y, method) {
    if(method < 0.2) {
        return noise(x * nscale, y * nscale);
    } else if (method < 0.4) {
        return noise(x * nscale, y * nscale) ** 2;
    } else if (method < 0.6) {
        return noise(x * nscale, y * nscale) ** 3.5;
    } else if (method < 0.8) {
        return 0.5;
    } else {
        return noise(x * nscale, y * nscale) ** 7;
    }
}

class Cell {
    constructor(top_left, bottom_right, parent) {
        this.top_left = top_left;
        this.x1 = top_left[0];
        this.y1 = top_left[1];

        this.parent = parent;
        this.depth = parent.depth;
        this.gridRange = parent.parent.gridRange

        this.bottom_right = bottom_right;
        this.x2 = bottom_right[0];
        this.y2 = bottom_right[1];

        this.width = abs(this.x2 - this.x1);
        this.height = abs(this.y2 - this.y1);

        this.center = [(this.x1 + this.x2)/2, (this.y1 + this.y2)/2,];
        this.nVal = noise(this.center[0]*nscale, this.center[1]*nscale, z);

        this.pts = clockwise(rectPts(this.top_left, this.bottom_right, this.nVal));
    }

    draw() {
        push();
        let col = colorGetter(this.nVal)
        stroke(0)
        fill(col)
        strokeWeight(1.5)

        if(this.nVal > 0.6  && this.depth <= 1) {
            // Subdivide this cell into its own pattern
            new PatternManager(
                [ceil(this.gridRange[0]/2), ceil(this.gridRange[1]/4 + 0.5)], this.depth, this.top_left, this.bottom_right
            );
        } else {
            lineBuilder(this.pts)
        }

        pop()
    }
}

function colorGetter(val) {
    let palette = noise(width/2*nscale, height/2*nscale)**2
    let col1, col2, col3

    if(palette < 0.1) {
        col1 = color(0)
        col2 = color(128)
        col3 = color(256)
    } else if (palette < 0.2) {
        col1 = color(256)
        col2 = color(128)
        col3 = color(20)
    } else {
        let off = 360*(noise(width/2*nscale, height/2*nscale))

        let hue = (off + lerp(0, 360, noise(width*nscale, height*nscale)**2))%360;
        let sat1 = lerp(30, 100, noise(width+1*nscale, height+1*nscale));
        let bright1 = lerp(30, 100, noise(width+2*nscale, height+2*nscale));

        let sat2 = lerp(30, 100, noise(width+10*nscale, height+10*nscale));
        let bright2 = lerp(30, 100, noise(width+20*nscale, height+20*nscale));

        let sat3 = lerp(30, 100, noise(width+100*nscale, height+100*nscale));
        let bright3 = lerp(30, 100, noise(width+200*nscale, height+200*nscale));

        let hue_left = abs((hue-150)%360);
        let hue_right = (hue+150)%360

        push();
        colorMode(HSB);
        col1 = color(hue_left, sat1, bright1)
        col2 = color(hue, sat2, bright2)
        col3 = color(hue_right, sat3, bright3)
        pop();
    }

    if(val < 0.5) {
        return lerpColor(col1, col2, map(val, 0, 0.5, 0, 1));
    } else {
        return lerpColor(col2, col3, map(val, 0.5, 1, 0, 1));
    }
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
    let count = (circumference*amount)/3;

    let pts = []

    for(let i = 0; i <= count; i++) {
        let t = i/count;
        let a = lerp(start, end, t);

        let x = pt[0] + r*cos(a);
        let y = pt[1] + r*sin(a);

        pts.push(noisePt(x, y, 1.2))
    }
    return pts;
}

function lineBuilder(points = []) {
    beginShape();
    points.forEach(p => curveVertex(...p));
    endShape(CLOSE);
}

function linePts(p1, p2) {
    let count = dist(...p1, ...p2)/3;
    let pts = [];

    for(let i = 0; i <= count; i++) {
        let t = i/count;

        let x = lerp(p1[0], p2[0], t);
        let y = lerp(p1[1], p2[1], t);

        pts.push(noisePt(x, y, 1.5));
    }

    return pts;
}

function clockwise(pts) {
    let total = 0;
    for(let i = 0; i < pts.length; i++) {
        let p1 = pts[i];
        let p2 = pts[(i+1)%pts.length];
        total += (p2[0]-p1[0])*(p2[1]+p1[1]);
    }
    if(total > 0) { // total < 0 means it's counter-clockwise.
        for(let i = 0; i < floor(pts.length/2); i++) {
            [pts[i], pts[pts.length-1-i]] = [pts[pts.length-1-i], pts[i]];
        }
    }
    return pts;
}

function noisePt(x, y, strength = 1) {
    let n = noise(x*nscale, y*nscale);
    let a = lerp(0, 2*PI, n);
    return [x+cos(a)*strength, y+sin(a)*strength];
}
