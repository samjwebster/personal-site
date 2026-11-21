let p;
let lightCol, darkCol;
let dim;
let threads = [];
let threadCount;
let shapesA = [], shapesB = [];
let d = false;
let renderGen;



function setup() {
    let cnv = createCanvas(window.innerWidth, window.innerHeight);
    cnv.parent("canvas_container");

    dim = min(width, height);

    let reset_button = document.getElementById("reset-button");
    reset_button.onclick = regenerate;
    
    regenerate();
}


function regenerate() {
    threads = [];
    shapesA = [];
    shapesB = [];
    d = false;

    p = getPalette({ banks: [basicBank, porcelainBank, complimentaryBank, albersBank, bauhausBank], shuffle: false });
    if(random()>0.70) p.makeMonochromaticFocus(true, p.getRandomIndex(), 0.25);
    // p.saturate(0.75)
    p.shuffle();

    let cols = [...p.colors];
    let sortByBright = (a, b) => {
        return brightness(a) - brightness(b);
    }
    cols.sort(sortByBright)

    darkCol = cols[0];
    lightCol = cols[cols.length-1];

    darkCol = lerpColor(darkCol, color(0), 0.60);
    lightCol = lerpColor(lightCol, color(255), 0.30);

    background(darkCol);

    setupStuff();

    renderGen = renderThreads();
    loop();
}


function draw() {
    let val = renderGen.next();
    if(!d && val.done == true) {
        d = true;
        granulate(5);
        noLoop();
    }
}

function setupStuff() {
    randCol = () => {return p.getRandomIndex()};

    threadCount = round(random(30, 70));
    // threadCount = 50;

    let gridCount = round((threadCount / 4) * random(0.5, 1));
    gridIdea(gridCount);

    // threadCount = 90
    // threadCount = 60;
    wavelength = dim/(threadCount-1);

    let vCol = 0;
    let hCol = 1;

    let thickness = dim/threadCount;
    let thicknessMod = random(0.20, 0.70);
    thickness *= thicknessMod;

    let flip = random([true, false])

    let perfect = random()>0.80

    for(let i = 0; i < threadCount; i++) {
        let t = i/(threadCount-1);
        let cx = t*width;
        let cy = t*height;

        let hcStart = random()<0.75 ? hCol : randCol();
        let hcEnd;
        if(hcStart == hCol) {
            hcEnd = random()<0.75 ? hCol : randCol();
        } else {
            hcEnd = random()<0.10 ? hCol : randCol();
        }

        let vcStart = random()<0.75 ? vCol : randCol();
        let vcEnd;
        if(vcStart == vCol) {
            vcEnd = random()<0.75 ? vCol : randCol();
        } else {
            vcEnd = random()<0.10 ? vCol : randCol();
        }

        let hPoints = [
            [cx, 0],        // Start
            [cx, height],   // End
        ];

        if (!perfect && random() > 0.75) {
            let idx = random()>0.5 ? 0 : 1;
            hPoints[idx][0] += (random()>0.5?-1:1)*(random(0.5, 0.9))*((height/threadCount)*0.5);
        }

        let vPoints = [
            [0, cy],        // Start
            [width, cy],   // End
        ];

        if (!perfect && random() > 0.75) {
            let idx = random()>0.5 ? 0 : 1;
            vPoints[idx][0] += (random()>0.5?-1:1)*(random(0.5, 0.9))*((width/threadCount)*0.5);
        }

        // Horizontal Thread
        threads.push(new Thread(
            ...hPoints,
            hcStart,        // Start Color Index
            hcEnd,          // End Color Index
            thickness,      // Thickness
            flip            // Flip
        ));

        // Vertical Thread
        threads.push(new Thread(
            ...vPoints,
            vcStart,        // Start Color Index 
            vcEnd,          // End Color Index
            thickness,      // Thickness
            !flip           // Flip
        ));
    }
}

function sortByDepth(a, b) {
    return a[2] - b[2];
}

function border(amt) {
    push();

    let b = dim*amt;
    noStroke();

    drawingContext.filter = "blur("+ceil(dim*0.025)+"px)";
    fill(0);
    
    rect(0,0,width,b);
    rect(0,height-b,width,b);
    rect(0,0,b,height);
    rect(width-b,0,b,height);

    drawingContext.filter = "none";
    fill(p.r());

    rect(0,0,width,b);
    rect(0,height-b,width,b);
    rect(0,0,b,height);
    rect(width-b,0,b,height);

    pop();
}

function* renderThreads() {
    console.log("render started");
    let allThings = [];
    threads.forEach(t => {
        t.pts.forEach(p => {
            allThings.push(p);
        });
    });

    allThings.sort(sortByDepth);

    console.log("threads sorted");
    console.log(allThings.length + " things to render");

    let darkRange = [dim/threadCount*0.40, dim/threadCount*0.50];
    let lightRange = [dim/threadCount*0.20, dim/threadCount*0.40];


    let skipper = 2500;

    let s = round((allThings.length/skipper)/30) + 3
    console.log(s + " seconds")
    // saveGif("render", s);

    noStroke();

    for(let i = 0; i < allThings.length; i++) {
        let thing = allThings[i];
        // if(thing.length == 6) print(thing);
        // if(thing.length == 4) continue;
        let a, c, d, met;
        
        // a = [
        //     thing[0], thing[1],
        // ];
        d = thing[2];
        c = thing[3];
        met = thing[4];
        
        // else if (thing.length == 6) {
        //     a = [
        //         thing[0], thing[1],
        //     ];
        //     d = thing[2];
        //     b = [
        //         thing[3], thing[4],
        //     ]
        //     c = thing[5];
        // }

        if(met) c = lerpColor(c, color(240), 0.5);

        let r;
        if(d > 0.5) {
            let t = (d-0.5)*2;
            c = lerpColor(c, lightCol, t);
            r = lerp(...lightRange, 1 - t);
        } else if(d < 0.5) {
            let t = (d*2);
            c = lerpColor(c, darkCol, 1 - t);
            r = lerp(...darkRange, 1-t);
        }
        
        c = jc(c);

        if(met) {
            fill(c);
            circle(thing[0], thing[1], r/1.5);
        } else {
            gradCircle(thing[0], thing[1], r, c);
        }

        
        // if(thing.length == 4) {
        //     // fill(c);
        //     circle(a[0], a[1], r);
        //     // gradCircle(a[0], a[1], r, c);
        //     // circle(a[0], a[1], lerp(...rRange, 1-((d+1)/2)));
        // } else if (thing.length == 6) {
        //     noFill();
        //     stroke(c);
        //     strokeWeight(1);
        //     line(...a, ...b);
        // }
        if(i % skipper == 0) yield 1
    };
    yield 1;

    
    // border(random([0, 0, 0.01, 0.02, 0.025]));
    // border(random([0.01, 0.015, 0.02, 0.025]));
    // sborder(0.05);

    yield 1;
}

function gradCircle(x, y, r, c) {

    let tc = color(red(c), green(c), blue(c), 0);
    radialGradient(x, y, 0, x, y, r/2, c, tc);
    circle(x, y, r);

}

function radialGradient(sX, sY, sR, eX, eY, eR, colorS, colorE){
    let gradient = drawingContext.createRadialGradient(
      sX, sY, sR, eX, eY, eR
    );
    gradient.addColorStop(0, colorS);
    gradient.addColorStop(1, colorE);
  
    drawingContext.fillStyle = gradient;
}

function gridIdea(ct) {
    let groupVert = random(["a", "b"]);
    let groupHorz = groupVert == "a" ? "b" : "a";
    
    let pushVert = (a) => {
        if(groupVert == "a") shapesA.push(a);
        else shapesB.push(a);
    }

    let pushHorz = (a) => {
        if(groupHorz == "a") shapesA.push(a);
        else shapesB.push(a);
    }

    // let vOff = floor(random(1, p.size));
    // let hOff = floor(random(1, p.size));

    let newVert = (top, bot) => {
        return [
            "line-horizontal", top, bot, floor(random(1, p.size))
        ];
    }

    let newHorz = (left, right) => {
        return [
            "line-vertical", left, right, floor(random(1, p.size))
        ];
    }

    let step = min(width, height)/ct;
    let offRange = [step * -0.5, step * 0.5];

    let vs = []
    let hs = []

    for(let i = 1; i < ct; i++) {
        let t = i/ct;
        let cx = lerp(-0.5*width, 1.5*width, t);
        let cy = lerp(-0.5*height, 1.5*height, t);

        // Vertical
        let top = [cx, 0];
        let n_top = adjNoise(...top);
        top[0] += lerp(...offRange, n_top);

        let bot = [cx, height];
        let n_bot = adjNoise(...bot);
        bot[0] += lerp(...offRange, n_bot);

        vs.push(newVert(top, bot));

        // Horizontal
        let left = [0, cy];
        let n_left = adjNoise(...left);
        left[1] += lerp(...offRange, n_left);

        let right = [width, cy];
        let n_right = adjNoise(...right);
        right[1] += lerp(...offRange, n_right);

        hs.push(newHorz(left, right));
    }

    vs.reverse()
    hs.reverse()
    // console.log(vs, hs)
    for(let i = 0; i < ct-1; i++) {
        pushVert(vs[i]);
        pushHorz(hs[i]);
    }
    // console.log(shapesA, shapesB)
}

function adjNoise(x=0, y=0, z=0) {
    let n = noise(x, y, z);
    n = map(n, 0.18, 0.82, 0, 1);
    if(n < 0) n = 0;
    if(n > 1) n = 1;
    return n;
}

function addCircle(group, pos, r, col) {
    let entry = [
        "circle", pos, r, col
    ];
    if(group == "a") {
        shapesA.push(entry);
    } else if(group == "b") {
        shapesB.push(entry);
    }
}

function isLeft([x, y], [x1, y1], [x2, y2]) {
    return ((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1)) > 0;
}

function isAbove([x, y], [x1, y1], [x2, y2]) {
    return ((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1)) < 0;
}

class Thread {
    constructor(start, end, colStart, colEnd, thickness, aFlip) {
        this.start = start;
        this.end = end;
        this.col = colStart;

        this.colStart = colStart;
        this.colEnd = colEnd;

        this.thickness = thickness;

        this.aFlip = aFlip;

        // this.metallic = random() > 0.85;
        this.metallic = false;

        this.generate();
    }

    getCol(pos) {
        // let c = lerpColor(this.colStart, this.colEnd, t);
        // let c = lerpColor(p.get(this.colStart), p.get(this.colEnd), t);
        // if(random() > 0.95) return c;

        let easeOutQuad = (x) => {
            return 1 - (1 - x) * (1 - x);
        }

        let shapeList = this.aFlip ? shapesA : shapesB;
        for(let i = 0; i < shapeList.length; i++) {
            let s = shapeList[i];

            switch (s[0]) {
                case "circle":
                    // Check if we're within the circle
                    let d = dist(...pos, ...s[1]);
                    if(d < s[2]) {
                        // let dt = easeOutQuad(1 - (d/s[2]));
                        // return lerpColor(c, s[3], dt);
                        return s[3];
                    }
                    break;
                case "line-horizontal":
                    // Check if we're above the line
                    if(isAbove(pos, s[1], s[2])) {
                        return s[3];
                    }
                    break;
                case "line-vertical":
                    // Check if we're to the left of the line
                    if(isLeft(pos, s[1], s[2])) {
                        return s[3];
                    }
                    break;
                default:
                    break;
            }
        }

        return 0;
    }

    generate() {
        this.pts = [];
        let wCt = ceil(this.thickness/1.25) * 2;

        let dirVec = p5.Vector.sub(createVector(...this.start), createVector(...this.end)).normalize();

        let leftDir = dirVec.copy().rotate(-1*PI/2);
        let rightDir = dirVec.copy().rotate(PI/2);

        let left = leftDir.copy().mult(this.thickness/2);
        let right = rightDir.copy().mult(this.thickness/2);

        let xRange = [min(left.x, right.x), max(left.x, right.x)];
        let yRange = [min(left.y, right.y), max(left.y, right.y)];

        for(let i = 0; i < 2; i++) {
            let t = round(xRange[i], 3);
            if(!t) {
                xRange[i] = round(xRange[i]);
            } else {
                xRange[i] = t;
            }
        }

        for(let i = 0; i < 2; i++) {
            let t = round(yRange[i], 3);
            if(!t) {
                yRange[i] = round(yRange[i]);
            } else {
                yRange[i] = t;
            }
        }

        let d = dist(...this.start, ...this.end);
        let ct = 3 + d;
        for(let i = 0; i < ct; i++) {
            let t = i/(ct-1);

            let pos = lerpPos(this.start, this.end, t);

            let currColOffset = this.getCol(pos);
            let currColStart = (this.colStart + currColOffset) % p.size;
            let currColEnd = (this.colEnd + currColOffset) % p.size;
            let currCol = lerpColor(p.get(currColStart), p.get(currColEnd), t);

            let depth = gd(...pos);
            if(this.aFlip) depth *= -1;

            let weightBalance = 0.5;
            
            for(let j = 0; j < wCt; j++) {

                let norms = [
                    random(-1, 1),
                    random(-1, 1),
                ];

                let asVec = createVector(...norms);

                let dirDistL = asVec.dist(leftDir);
                let dirDistR = asVec.dist(rightDir);

                let edgeNearness = 1-max(dirDistL, dirDistR);

                let xOff = norms[0]*(this.thickness/2);
                let yOff = norms[1]*(this.thickness/2);

                // let currDepth = (depth + edgeNearness) * 0.6;
                let currDepth = map((weightBalance*depth) + ((1-weightBalance)*edgeNearness), -1, 1, 0, 1);
                // if(random()>0.99) console.log(currDepth);

                this.pts.push([
                    pos[0]+xOff, pos[1]+yOff, 
                    currDepth,
                    currCol,
                    this.metallic ? random()>0.975:false
                ]);
            }
        }
    }
}

function jc(c, t  = 0.01) {
    let ls = c.levels;
    return color(
        ls[0] + random(-t, t)*255,
        ls[1] + random(-t, t)*255,
        ls[2] + random(-t, t)*255,
        ls[3]
    );
}


let wavelength;
let done = false;
function gd(x, y) {

    x = PI*(x/wavelength)-(PI/2);
    y = PI*(y/wavelength);
   
    return sin(x)*cos(y)
}