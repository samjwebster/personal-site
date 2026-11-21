let p;
let nz = 0;
let sizeNz = 0;
let b;
let gen;
let img;
let mode;
let cloudZ;
let done = false;

function setup() {
    let cnv = createCanvas(window.innerWidth, window.innerHeight);
    cnv.parent("canvas_container");

    let reset_button = document.getElementById("reset-button");
    reset_button.onclick = regenerate;
    
    regenerate();
}

function regenerate() {
    done = false;
    
    background("#DDD6CD");
    granulate(5);

    // let rez = 500;
    // let ar = [1,1];
    // createCanvas(rez, (rez/ar[0])*ar[1]);

    // Palette setup
    p = getPalette({ banks: [porcelainBank, albersBank, bauhausBank], shuffle: false });
    p.shuffle();
    // p.saturate(0.75);
    // p.sort("hue", random([true, false]));

    b = new Brush();
    noStroke();
    
    sizeNz = random()*1023;

    colorMode(RGB);
    let g = new Grid();
    gen = g.render();
    loop();
}


function draw() {
    let v = gen.next();
    // check if generator is done
    if (v.done && done == false) {
        console.log("done");
        done = true;
        noLoop();
        granulate(5);
    }
}

class Grid {
    constructor(mapping = undefined) {
        if(mapping == undefined) {
            this.mapping = createBaseMapping(-0.05);
        } else {
            this.mapping = mapping;
        }
        this.size = round(random(40, 70));
        // this.size = 30;

        this.nz = random(1000);
        cloudZ = random(1000);
        this.generate();
    }

    generate() {
        this.cells = [];
        for (let i = 0; i < this.size; i++) {
            let ti = i/this.size;
            
            this.cells.push([]);
            for (let j = 0; j < this.size; j++) {
                let tj = j/this.size;

                let mappedCorners = [
                    [i/this.size, j/this.size],
                    [(i+1)/this.size, j/this.size],
                    [i/this.size, (j+1)/this.size],
                    [(i+1)/this.size, (j+1)/this.size],
                ].map(c => this.mapping.map(...c));

                let mapping = new Mapping(...mappedCorners);

                let n = adjNoise(ti * 1.5, tj * 1.5, this.nz);
                // let n = adjNoise(ti * 1.15, tj * 10 * (tj**5), this.nz);
                // let n = adjNoise(ti * 2, tj * 2, this.zCloud);

                let c = mapColor(n);

                this.cells[i].push(new Cell(this, mapping, c, n));
                this.cells[i][this.cells[i].length-1].depth = n;
            }
        }
    }

    *render() {
        // Sort cells by depth and then by y position
        this.cells = this.cells.flat().sort((a, b) => {
            if (a.depth === b.depth) {
                return b.mapping.bottomLeft[0] - a.mapping.bottomLeft[0];
            }
            return b.depth - a.depth;
        });

        let yieldStep = 3;
        let counter = 0;

        // let frames = this.cells.length/yieldStep;
        // saveGif('render', round(frames/30) + 3);

        // background(lerpColor(
        //     color(225), p.r(), 0.15
        // ));
        // granulate(5);
        // yield 1;

        // this.cells.forEach(cell => cell.renderBase());
        // filter(BLUR, 3);
        // yield 1;

        for(let i = 0; i < this.cells.length; i++) {
            this.cells[i].render();
            
            counter++;
            if(counter % yieldStep == 0) yield;
        }
    }
}

class Cell {
    constructor(parent, mapping, c) {
        this.parent = parent;
        this.mapping = mapping;
        this.c = c;

        let mapWidth = (
            (this.mapping.topRight[0] - this.mapping.topLeft[0]) + 
            (this.mapping.bottomRight[0] - this.mapping.bottomLeft[0])
        );

        let mapHeight = (
            (this.mapping.bottomLeft[1] - this.mapping.topLeft[1]) +
            (this.mapping.bottomRight[1] - this.mapping.topRight[1])
        );

        this.mapWidth = (mapWidth + mapHeight)/2;
    }

    renderBase() {
        this.mapping.renderFill(this.c);
        return;
    }

    render() {
        nz = this.depth;

        for(let i = 0; i < 3; i++) {
            let x = random(0, 1);
            let y = random(0, 1);
            let pt = this.mapping.map(x, y);
            if(!onScreen(...pt)) continue;

            let c = this.c;
            // if(pt[1] < 0.6*height) {
            //     let nCol = adjNoise(
            //         pt[0]*0.05, 
            //         pt[1]*0.03, 
            //         sizeNz
            //     );

            //     // let nCloud = adjNoise(
            //     //     pt[0]*0.005, 
            //     //     pt[1]*0.03,
            //     //     cloudZ
            //     // );

            //     // if(abs(nCloud - nCol) < 0.07) {
            //     //     c = p.get(0);
            //     // }
            // }

            let r = lerp( // 0.25, 1.50
                0.50, 2.0, adjNoise(pt[0]*0.1, pt[1]*0.1, sizeNz)
            ) * this.mapWidth;

            if(random() > 0.50) {
                let currLine = genBez(...pt, r);
                b.bez(currLine.start, currLine.end, currLine.aAnchor, currLine.bAnchor, c);
            } else {
                let currLine = genLine(...pt, r);
                b.line(currLine.start, currLine.end, c);
            }
        }
    }
}

function mapColor(t) {
    if(t == 0) t += 0.001;

    let ts = lerp(0, p.size-1, t);

    let lowerBound = floor(ts);
    let upperBound = ceil(ts);
    let tMapped = map(ts, lowerBound, upperBound, 0, 1);

    let mode = "RGB"
    let newCol;

    if(mode == "HSB") {
        newCol = lerpColorHSB(p.get(lowerBound), p.get(upperBound), tMapped);
    } else if (mode == "RGB") {
        newCol = lerpColor(p.get(lowerBound), p.get(upperBound), tMapped);
    }

    return newCol;
}

function lerpColorHSB(a, b, t) {
    let h, s, br;
    let ha = hue(a);
    let hb = hue(b);
    let sa = saturation(a);
    let sb = saturation(b);
    let ba = brightness(a);
    let bb = brightness(b);

    if(sb > sa) {
        s = lerp(sa, sb, t);
    } else {
        s = lerp(sb, sa, 1-t);
    }

    if(bb > ba) {
        br = lerp(ba, bb, t);
    } else {
        br = lerp(bb, ba, 1-t);
    }

    // Hue is cyclic, so we need to find the shortest path
    let diff = abs(hb - ha);
    if(diff > 180) {
        if(hb > ha) {
            ha += 360;
        } else {
            hb += 360;
        }
    }

    h = lerp(ha, hb, t) % 360;

    colorMode(HSB);
    let newCol = color(h, s, br);
    colorMode(RGB);
    return newCol;
}

function sampleImgColor(i, j) {
    let x = i*img.width;
    let y = j*img.height;

    let col = img.get(x, y);

    return col;
}

function paperTexture(col) {
    // col = lerpColor(col, color(0), 0.5);

    loadPixels();

    let lightCol = lerpColor(col, color(255), 0.05);
    let darkCol = lerpColor(col, color(0), 0.05);

    // let 

    let paperZ = random()*1023;
    let xDetail = 0.08;
    let yDetail = 0.16; // 0.25;

    for(let i = 0; i < width; i++) {
        for(let j = 0; j < height; j++) {
            let n = map(
                adjNoise(
                    i*xDetail + random(-0.005, 0.005), 
                    j*yDetail + random(-0.005, 0.005), 
                    paperZ + j*25),
                0, 1,
                0, 1
            );
            let c;
            if(n > 0.5) {
                let mod_n = map(n, 0.5, 1, 0, 1);
                c = lerpColor(col, lightCol, mod_n);
            } else {
                let mod_n = map(n, 0, 0.5, 0, 1);
                c = lerpColor(col, darkCol, mod_n);
            }
            set(i, j, c)
        }
    }

    updatePixels();

}

function genLine(x, y, d) {
    let n = lerp(0, 1, adjNoise(x*0.01, y*0.01, nz));
    // n += random(-0.1, 0.1);
    n += random(-0.05, 0.05);
    let a = n*TAU;
    let endX = x + cos(a) * d;
    let endY = y + sin(a) * d;

    // return [[x, y], [endX, endY]];
    return {
        start: [x, y],
        end: [endX, endY],
    };
    // line(x, y, endX, endY);
}

function genBez(x, y, d) {
    let nd = 0.002;

    let n = lerp(0, 1, adjNoise(x*nd, y*nd, nz));
    n += random(-0.05, 0.05);
    let a = n*TAU;
    let endX = x + cos(a) * d;
    let endY = y + sin(a) * d;

    // let maxAnchorDist = d

    let lineDir = createVector(endX-x, endY-y).normalize();

    // Create the first anchor 
    let at = lerp(0.25, 0.75, adjNoise(x*nd, nz*nd, y*nd)); // Dist between start and end
    let aat = TAU * lerp(-1, 1, adjNoise(x*nz*nd, nz*nd, y*nd)); // Angle of offset
    let ad = d/2 * adjNoise(y*nd, nz*nd, x*nd); // Distance of offset

    let aPos = createVector(...lerpPos([x, y], [endX, endY], at));
    let aDir = p5.Vector.fromAngle(lineDir.heading() + aat);
    let aOffset = aDir.mult(ad);
    let aAnchor = p5.Vector.add(aPos, aOffset);

    // Create the second anchor
    let bt = lerp(0.25, 0.75, adjNoise(nz*nd, x*nd, y*nd));
    let bat = TAU * lerp(-1, 1, adjNoise(nz*nd, x*nd, y*nd));
    let bd = d/2 * adjNoise(nz*nd, y*nd, x*nz*nd);

    let bPos = createVector(...lerpPos([x, y], [endX, endY], bt));
    let bDir = p5.Vector.fromAngle(lineDir.heading() + bat);
    let bOffset = bDir.mult(bd);
    let bAnchor = p5.Vector.add(bPos, bOffset);

    // return [[x, y], [endX, endY]];
    return {
        start: [x, y],
        end: [endX, endY],
        aAnchor: [aAnchor.x, aAnchor.y],
        bAnchor: [bAnchor.x, bAnchor.y],
    };

}

function adjNoise(x=0, y=0, z=0) {
    let n = noise(x, y, z);
    n = map(n, 0.18, 0.82, 0, 1);
    if(n < 0) n = 0;
    if(n > 1) n = 1;
    return n;
}

function easeInOutCirc(x) {
    return x < 0.5
        ? (1 - sqrt(1 - pow(2 * x, 2))) / 2
        : (sqrt(1 - pow(-2 * x + 2, 2)) + 1) / 2;
}

function gradFill(posStart, posEnd, colorStart, colorEnd) {
    let gradient = drawingContext.createLinearGradient(
        ...posStart, ...posEnd
    );
    try {
        gradient.addColorStop(0, colorStart);
        gradient.addColorStop(1, colorEnd);
        drawingContext.fillStyle = gradient;

    } catch(e) {
        console.log("Error creating gradient:", e);
        console.log("Color start:", colorStart, "Color end:", colorEnd);
        fill(colorStart);
    }
    
}