let p, c;
let bgcol;
let hyp;
let granulated;

let w;

let altCol;
let renderGenerator;

function setup() {
    let cnv = createCanvas(window.innerWidth, window.innerHeight);
    cnv.parent("canvas_container");

    let reset_button = document.getElementById("reset-button");
    reset_button.onclick = regenerate;
    
    regenerate();
}

function regenerate() {
    granulated = false;

    w = min(width, height);

    p = getPalette({ banks: [basicBank, porcelainBank, albersBank, bauhausBank], shuffle: false });
    p.shuffle();
    // p.saturate(random(0.20, 0.55));

    let bgcol_start = p.get(0);
    push();
    colorMode(HSB);
    bgcol = color(hue(bgcol_start), saturation(bgcol_start) * 0.35, brightness(bgcol_start))
    pop();
    if(!bgcol) {
        background(127);
    }
    background(bgcol);

    altCol = lerpColor(p.r(), p.r(), random());

    hyp = sqrt(sq(width) + sq(height));

    c = new Composition();
    c.generate();
    renderGenerator = c.render();

    loop();
}

// function setup() {
//     createCanvas(750, 750);

//     w = min(width, height);

//     p = getPalette({ banks: [basicBank, porcelainBank, albersBank, bauhausBank], shuffle: false });
//     // p = getPaletteByName("bauhaus1");

//     p.shuffle();
//     // p.saturate(0.75);
//     p.saturate(random(0.20, 0.55));
    

//     let bgcol_start = p.get(0);
//     push();
//     colorMode(HSB);
//     bgcol = color(hue(bgcol_start), saturation(bgcol_start) * 0.35, brightness(bgcol_start))
//     pop();
//     if(!bgcol) {
//         background(127);
//     }
//     background(bgcol);

//     altCol = lerpColor(p.r(), p.r(), random());

//     hyp = sqrt(sq(width) + sq(height));

//     c = new Composition();
//     c.generate();
//     renderGenerator = c.render();

// }

function draw() {  
    let done = renderGenerator.next().done;
    if(done) {
        if(!granulated) {
            granulate(5);
            granulated = true;
        }
        noLoop();
    }
}

class Composition {
    constructor() {
        this.w = width * random(0.80, 1.10);
        this.h = height * random(0.80, 1.10);

        this.offsetSeed = round(random(1023)) + round(random(1023));

        this.divideMode = random(["normal", "horizontal", "vertical"]);
        this.renderMode = random(["normal", "horizontal", "vertical", "triangles"]);

        this.altMode = random([
            "none", "secondary", "unified"
        ]);
        this.altMode = "none";
        
        this.altCol = p.r();
        this.edgeCol = random([
            color(30, 30, 30),
            color(225, 225, 225),
            p.r(),
            lerpColor(p.r(), color(random([30, 225])), 0.75)
        ]);
        // this.edgeCol = p.r();

        this.renderEdges = random() < 0.50 ? false : true;
        // this.renderEdges = true;

        this.backgroundCanvas = createGraphics(width, height);
        this.backgroundCanvas.pixelDensity(2);
        this.midgroundCanvas = createGraphics(width, height);
        this.midgroundCanvas.pixelDensity(2);
        this.contentCanvas = createGraphics(width, height);
        this.contentCanvas.pixelDensity(2);
        this.contentCanvas.clear();
        this.shadowCanvas = createGraphics(width, height);
        this.shadowCanvas.pixelDensity(2);
    }

    generate() {
        this.corners = [
            new CornerPoint((width/2) - (this.w/2), (height/2) - (this.h/2)),
            new CornerPoint((width/2) + (this.w/2), (height/2) - (this.h/2)),
            new CornerPoint((width/2) + (this.w/2), (height/2) + (this.h/2)),
            new CornerPoint((width/2) - (this.w/2), (height/2) + (this.h/2))
        ];

        this.box = new Box(this.corners);
        this.box.subdivide(random([6, 7, 8, 9]));
        // this.box.subdivide();

        let dfsOffset = (box) => {
            box.corners.forEach(corner => corner.offset(random(0.005, 0.02)));
            if(box.subdivided) {
                box.children.forEach(b => dfsOffset(b));
            }
        }
        noiseSeed(this.offsetSeed);
        dfsOffset(this.box);

        return;
    }

    *generateBackground() {
        push();
        clear();

        let linearLayer = (alphaLevel) => {
            let randomAngle = random()*TAU;
            let angle1Range = [randomAngle, randomAngle + PI/2];
            let angle2Range = [randomAngle + PI, randomAngle + PI + PI/2];

            let angle1 = random(...angle1Range);
            let angle2 = random(...angle2Range);

            let pos1 = [width/2 + cos(angle1) * width/2, height/2 + sin(angle1) * height/2];
            let pos2 = [width/2 + cos(angle2) * width/2, height/2 + sin(angle2) * height/2];

            let col1 = p.r();
            col1 = color(red(col1), green(col1), blue(col1), alphaLevel);

            let col2 = p.r();
            col2 = color(red(col2), green(col2), blue(col2), alphaLevel);

            // linearGradient(pos1[0], pos1[1], pos2[0], pos2[1], col1, col2);
            
            // noStroke();
            // rect(0, 0, width, height);

            return () => {
                linearGradient(pos1[0], pos1[1], pos2[0], pos2[1], col1, col2);
                noStroke();
                rect(0, 0, width, height);
            }
        }

        let radialLayer = (alphaLevel) => {
            let randomAngle = random()*TAU;
            let pos = [
                width/2 + cos(randomAngle) * width/2,
                height/2 + sin(randomAngle) * height/2
            ];
            let randomRadius = random(0.66*w, 1.33*w);

            let col = p.r();
            col = color(red(col), green(col), blue(col), alphaLevel);
            let colTrans = color(red(col), green(col), blue(col), 0);

            // radialGradient(...pos, 0, ...pos, randomRadius, col, colTrans);
            // noStroke();
            // rect(0, 0, width, height);

            return () => {
                radialGradient(...pos, 0, ...pos, randomRadius, col, colTrans);
                noStroke();
                rect(0, 0, width, height);
            }
        }

        let layerCount = 4;
        // this.backgroundLayers = [];
        for(let i = 0; i < layerCount; i++) {
            blendMode(random([BLEND, i != 0 ? HARD_LIGHT : BLEND]));
            let layerFunction = random() > 0.50 ? linearLayer(random()*255) : radialLayer(random()*255);
            layerFunction();
            // this.backgroundLayers.push(layerFunction);
        }

        pop();

        let strokeCloud = (x, y, w, h, col) => {
            push();
            this.backgroundCanvas.noStroke();

            colorMode(HSB);

            let hu = hue(col);
            // let s = saturation(col) * random(0.25, 0.35);
            let s = saturation(col) * 0.50;
            let b = brightness(col);

            col = color(hu, s, b, 255);
            let colTrans = color(hu, s, b, 0);
            let colEdge = color(hu, s, b*0.75, 255);

            colorMode(RGB);

            let count = random([1, 2, 3]);
            let xDetail = 0.12;
            let yDetail = 0.12;

            let currentBlendMode = "BLEND";
            blendMode(BLEND);

            for(let i = 0; i < count; i++) {
                let pos = [
                    x + random()*w,
                    y + random()*h
                ];

                let n = adjNoise(pos[0]/width * xDetail, pos[1]/height * yDetail);
                let na = TAU*n;

                let rectWidth = random(width*0.075, width*0.125);
                let rectHeight = random(height*0.125, height*0.225);

                let offX = cos(na) * rectHeight;
                let offY = sin(na) * rectHeight;

                let centerEndpoints = [
                    [pos[0] - (offX/2), pos[1] - (offY/2)],
                    [pos[0] + (offX/2), pos[1] + (offY/2)]
                ];


                let angleLeft = na + PI/2;
                let angleRight = na - PI/2;

                let rectCorners = [
                    [centerEndpoints[0][0] + cos(angleLeft) * rectWidth/2, centerEndpoints[0][1] + sin(angleLeft) * rectWidth/2],
                    [centerEndpoints[1][0] + cos(angleLeft) * rectWidth/2, centerEndpoints[1][1] + sin(angleLeft) * rectWidth/2],
                    [centerEndpoints[1][0] + cos(angleRight) * rectWidth/2, centerEndpoints[1][1] + sin(angleRight) * rectWidth/2],
                    [centerEndpoints[0][0] + cos(angleRight) * rectWidth/2, centerEndpoints[0][1] + sin(angleRight) * rectWidth/2]
                ];

                if(random() > 0.90) {
                    if(currentBlendMode == "BLEND") {
                        blendMode(HARD_LIGHT);
                        currentBlendMode = "HARD_LIGHT";
                    } else if (currentBlendMode == "HARD_LIGHT") {
                        blendMode(BLEND);
                        currentBlendMode = "BLEND";
                    }
                }

                this.backgroundCanvas.fill(lerpColor(col, colTrans, random(0.1, 0.25)));
                this.backgroundCanvas.beginShape();
                for(let j = 0; j < rectCorners.length; j++) {
                    this.backgroundCanvas.vertex(...rectCorners[j]);
                }
                this.backgroundCanvas.endShape(CLOSE);

                blendMode(BLEND);

                for(let j = 0; j < rectCorners.length; j++) {
                    if(random() > 0.25) continue;
                    let next = (j + 1) % rectCorners.length;
                    sketchyLineNew(this.backgroundCanvas, rectCorners[j], rectCorners[next], colEdge, 0.5);
                }
            }


            pop();
        }

        let gridSection = (x, y, w, h, col) => {
            push();
            this.backgroundCanvas.noStroke();

            colorMode(HSB);

            let hu = hue(col);
            // let s = saturation(col) * random(0.25, 0.35);
            let s = saturation(col) * 0.33;
            let b = brightness(col);

            col = color(hu, s, b, 255);
            // let colTrans = color(hu, s, b, 0);
            let colEdge = color(hu, s, b*0.75, 255);

            colorMode(RGB);

            let corners = [
                new CornerPoint(x, y),
                new CornerPoint(x + w, y),
                new CornerPoint(x + w, y + h),
                new CornerPoint(x, y + h)
            ];

            corners.forEach(corner => {
                if(corner.x < 0.005*width || corner.x > 0.995*width || corner.y < 0.005*height || corner.y > 0.995*height) return;
                corner.offset(0.01)
            });

            // this.backgroundCanvas.fill(col);
            // this.backgroundCanvas.beginShape();
            // corners.forEach(c => this.backgroundCanvas.vertex(...c));
            // this.backgroundCanvas.endShape(CLOSE);  
            // return;
            

            renderPolygon(this.backgroundCanvas, corners, col, false);
            if(c.renderEdges && random() > 0.10) renderPolygonEdges(this.backgroundCanvas, corners, colEdge);

        }


        let xDetail = random(0.25, 10);
        let yDetail = random(0.25, 10);

        let currentCanvasImage = get();
        let smearDir = random(["vertical", "horizontal"]);

        let fillType = random(["gradient", "cloud", "grid"]);
        fillType = "gradient";

        if(fillType == "gradient") {
            this.backgroundCanvas.clear();
            this.backgroundCanvas.image(currentCanvasImage, 0, 0);
        } else {
            let dim;
            if(fillType == "cloud") dim = round(width/18);
            else if (fillType == "grid") dim = round(width/random(55, 80));
            print(dim)

            let positions = [];

            noStroke();
            for(let i = 0; i < dim; i++) {
                let xRange = [(i/dim)*width, ((i+1)/dim)*width];
                let x = lerp(...xRange, 0.5);
                for(let j = 0; j < dim; j++) {
                    let yRange = [(j/dim)*height, ((j+1)/dim)*height];
                    let y = lerp(...yRange, 0.5);

                    let n = adjNoise(x/width * xDetail, y/height * yDetail);

                    let samplePos;
                    if(smearDir == "vertical") {
                        samplePos = [x, floor(map(n, 0, 1, 0, height-1, true))];
                    } else if (smearDir == "horizontal") {
                        samplePos = [floor(map(n, 0, 1, 0, width-1, true)), y];
                    }

                    samplePos = [constrain(samplePos[0], 0, width-1), constrain(samplePos[1], 0, height-1)];

                    let col = color(...currentCanvasImage.get(...samplePos));

                    this.backgroundCanvas.fill(col);
                    this.backgroundCanvas.rect(xRange[0], yRange[0], xRange[1] - xRange[0], yRange[1] - yRange[0]);

                    if(fillType == "cloud") {
                        if(i > 0.05*dim && j > 0.05*dim && i < 0.95*dim && j < 0.95*dim && random() > 0.20) continue;
                        positions.push([xRange[0], yRange[0], xRange[1] - xRange[0], yRange[1] - yRange[0], col]);  
                    } else if (fillType == "grid") {
                        positions.push([xRange[0], yRange[0], xRange[1] - xRange[0], yRange[1] - yRange[0], col]);
                    }
                }
            }

            this.backgroundCanvas.background(bgcol);

            positions = shuffleArray(positions);

            let skip = 50;
            for(let i = 0; i < positions.length; i++) {
                let pos = positions[i];
                if(fillType == "cloud") strokeCloud(...pos);
                else if (fillType == "grid") gridSection(...pos);
                if(i % skip == 0) yield 1;
            }
        }

        print("Background complete.")
        
        clear();
        yield 1;
    }

    renderBackground() {
        image(this.backgroundCanvas, 0, 0);
    }

    renderMidground() {
        image(this.midgroundCanvas, 0, 0);
    }

    *generateMidground() {
        let lineCount = floor(random(0, 12));

        let guideAngle = random()*TAU;

        let lineCol = p.r();
        if(random()>0.50) {
            random()>0.50 ?
                lineCol = lerpColor(lineCol, color(0), 0.5) :
                lineCol = lerpColor(lineCol, color(255), 0.5);
        }

        let shapes = ["square", "circle", "both"];
        let shapeColMode = ["one", "two", "random"]
        let shapeCol = [p.r(), p.r()];
        let shapeSizeRange = [random(0.01, 0.05)]

        for(let i = 0; i < lineCount; i++) {
            let innerPos = [random(0.20, 0.80)*width, random(0.20, 0.80)*height];

            let angle = guideAngle + random(-0.05, 0.05)*PI;

            let forwardPos = [
                innerPos[0] + cos(angle) * width,
                innerPos[1] + sin(angle) * height
            ];

            let backPos = [
                innerPos[0] - cos(angle) * width,
                innerPos[1] - sin(angle) * height
            ];

            if(this.renderEdges == true) sketchyLineNew(this.midgroundCanvas, backPos, forwardPos, lineCol, 0.1, random(1.15, 1.5));
            else {
                this.midgroundCanvas.stroke(lineCol);
                this.midgroundCanvas.strokeWeight(width*random(0.001, 0.002));
                this.midgroundCanvas.line(backPos[0], backPos[1], forwardPos[0], forwardPos[1]);
            }

            let col;
            if(shapeColMode == "one") col = shapeCol[0];
            else if (shapeColMode == "two") col = random(shapeCol);
            else if (shapeColMode == "random") col = p.r();

            let shapeCount = round(random()*10);
            for(let j = 0; j < shapeCount; j++) {

            }
        




        }

        yield 1;

    }

    renderCurrentState() {
        clear();
        this.renderBackground();
        this.renderMidground();

        image(this.contentCanvas, 0, 0);
    }

    createShadow() {
        let contentMask = this.contentCanvas.get();

        let shadowColCanvas = createGraphics(width, height);
        shadowColCanvas.pixelDensity(2);
        shadowColCanvas.background(color(0, 40));
        let shadowImg = shadowColCanvas.get();

        shadowImg.mask(contentMask);
        this.shadowCanvas.image(shadowImg, 0, 0, width, height, 0, 0, shadowImg.width, shadowImg.height, COVER);
    }
    
    *render() {

        for(let v of this.generateBackground()) {
            this.renderBackground();
            yield v;
        }

        this.renderBackground();

        yield 1;

        // for(let v of this.generateMidground()) {
        //     this.renderMidground();
        //     yield v;
        // }

        // this.renderMidground();
        // yield 1;


        let skipChance = 0.25;
        
        let stack = [this.box];
        let toBeRendered = [];

        while(stack.length > 0) {
            let current = stack.pop();
            if(current.subdivided) {
                for (let i = 0; i < current.children.length; i++) {
                    stack.push(current.children[i]);
                }
            } else {
                if(random() < 1 - skipChance) toBeRendered.push(current);
            }
        }

        for(let box of toBeRendered) {
            box.render(this.contentCanvas);
            this.renderCurrentState();
            yield 1;
        }

        this.createShadow();

        this.renderBackground();

        // this.renderMidground();

        push();
        drawingContext.filter = "blur("+round(w * 0.025)+"px)";
        image(this.shadowCanvas, 0, 0, width, height, 0, 0, this.shadowCanvas.width/2, this.shadowCanvas.height/2.05, COVER);
        pop();

        image(this.contentCanvas, 0, 0);

        yield 1;
        return;
    }
}

class Box {
    constructor(corners) {
        this.corners = random() > 0.60 ? pullCorners(corners) : corners;

        this.subdivided = false;
        this.children = [];

        let avgPos = [0, 0];
        for(let i = 0; i < this.corners.length; i++) {
            avgPos[0] += this.corners[i].x;
            avgPos[1] += this.corners[i].y;
        }
        avgPos[0] /= this.corners.length;
        avgPos[1] /= this.corners.length;

        this.n = map(noise(avgPos[0] * 0.004, avgPos[1] * 0.004), 0.25, 0.75, 0, 1, true);

        this.col = p.r();
    }

    subdivide(n = 1) {
        for(let i = 0; i < n; i++) {
            this.subdivideOnce();
        }
    }

    subdivideOnce() {

        if(random() > 0.90) return;
        if(this.subdivided == true) {
            for (let i = 0; i < this.children.length; i++) {
                this.children[i].subdivide();
            }
            return;
        }

        this.subdivided = true;
        let method = random([1, 1.5])
        method = 1.5;

        // Box Subdivision Methods
        if (method == 1 || method == 1.5) { // 1. Horizontal/Vertical (Even, Slanted)
            let vertical;

            if(c.divideMode == "normal") {
            
                let avgWidth = (this.corners[1].x - this.corners[0].x)/4 + (this.corners[2].x - this.corners[3].x)/4;
                let avgHeight = (this.corners[3].y - this.corners[0].y)/4 + (this.corners[2].y - this.corners[1].y)/4;

                // If one side is significantly smaller than the other, only subdivide on the larger side
                if(min(avgWidth, avgHeight)/max(avgWidth, avgHeight) < 0.50) {
                    vertical = avgWidth > avgHeight;
                } else {
                    vertical = random([true, false]);
                }
            } else if (c.divideMode == "horizontal") {
                vertical = false;
            } else if (c.divideMode == "vertical") {
                vertical = true;
            }

            let positions;
            let p1 = random(0.35, 0.65);
            let p2 = random(0.35, 0.65);

            if (method == 1.5) {
                positions = [
                    p1, p2
                ];
            } else {
                positions = [
                    p1, p1
                ];
            }


            if(vertical) {
                let newTop = new CornerPoint(...lerpPosVec(this.corners[0], this.corners[1], positions[0]));
                let newBottom = new CornerPoint(...lerpPosVec(this.corners[3], this.corners[2], positions[1]));

                let cornersLeft = [
                    this.corners[0],
                    newTop,
                    newBottom,
                    this.corners[3]
                ];
                
                let cornersRight = [
                    newTop,
                    this.corners[1],
                    this.corners[2],
                    newBottom
                ];

                this.children.push(new Box(cornersLeft));
                this.children.push(new Box(cornersRight));
            } else {
                let newLeft = new CornerPoint(...lerpPosVec(this.corners[0], this.corners[3], positions[0]));
                let newRight = new CornerPoint(...lerpPosVec(this.corners[1], this.corners[2], positions[1]));

                let cornersTop = [
                    this.corners[0],
                    this.corners[1],
                    newRight,
                    newLeft
                ];
                
                let cornersBottom = [
                    newLeft,
                    newRight,
                    this.corners[2],
                    this.corners[3]
                ];

                this.children.push(new Box(cornersTop));
                this.children.push(new Box(cornersBottom));
            }
        }
    }

    render(canv) {
        let renderType = random(["lattice", "triangles"]); // FULL

        if(c.renderMode == "triangles") renderType = "triangles";
   
        let primary = this.col;
        let secondary = lerpColor(this.col, p.r(), 0.5);
        let edgeCol = c.edgeCol;

        if(renderType == "triangles") {
            let triPairs = [
                [
                    [this.corners[0], this.corners[1], this.corners[2]],
                    [this.corners[0], this.corners[2], this.corners[3]]
                ], [
                    [this.corners[1], this.corners[2], this.corners[3]],
                    [this.corners[0], this.corners[1], this.corners[3]]
                ]
            ];

            let triPair = shuffleArray(random(triPairs));

            let colors = shuffleArray([primary, secondary]);

            if(c.altMode != "none") {
                renderPolygon(canv, triPair[0], colors[0]);
            }
            if (c.renderEdges) renderPolygonEdges(canv, triPair[0], edgeCol);

            renderPolygon(canv, triPair[1], colors[1]);
            if (c.renderEdges) renderPolygonEdges(canv, triPair[1], edgeCol);
            return;
        }

        let vertical;

        if(c.renderMode == "normal") {
            let avgWidth = (this.corners[1].x - this.corners[0].x)/4 + (this.corners[2].x - this.corners[3].x)/4;
            let avgHeight = (this.corners[3].y - this.corners[0].y)/4 + (this.corners[2].y - this.corners[1].y)/4;

            // If one side is significantly smaller than the other, only subdivide on the larger side
            if(min(avgWidth, avgHeight)/max(avgWidth, avgHeight) < 0.75) {
                vertical = avgWidth > avgHeight;
            } else {
                vertical = random([true, false]);
            }
        } else if (c.renderMode == "horizontal") {
            vertical = false;
        } else if (c.renderMode == "vertical") {
            vertical = true;
        }

        let flip = random() > 0.5;

        let latticeFill = random(["flip", "lerp"]);

        if(vertical) { // Vertical Subdivision - dividing the box into two vertical halves because it is wider than it is tall
            if(renderType == "lattice") {

                let centerLine = [
                    lerpPosVec(this.corners[0], this.corners[3], 0.50),
                    lerpPosVec(this.corners[1], this.corners[2], 0.50)
                ];
                let centerT = dist(centerLine[0][0], centerLine[0][1], centerLine[1][0], centerLine[1][1])/hyp;

                let subCount = map(centerT, 0, 1, 1, round(random(8, 11)), true);

                // let subCount = random([3, 4, 5]);

                let cornerPairs = [
                    [this.corners[0], this.corners[3]],
                ]
                
                for(let i = 1; i < subCount; i++) {
                    let t = i / subCount;

                    let currCornerA = new CornerPoint(...lerpPosVec(this.corners[0], this.corners[1], t));
                    let currCornerB = new CornerPoint(...lerpPosVec(this.corners[3], this.corners[2], t));

                    let currCorners = [
                        cornerPairs[i-1][0],
                        currCornerA,
                        currCornerB,
                        cornerPairs[i-1][1]
                    ];

                    let altTruth = flip ? i%2 == 0 : i%2 != 0;
                    let fillCol, colorT = map(i, 1, subCount-1, 0.0, 1.0);;
                    if(latticeFill == "flip") fillCol = altTruth ? primary : secondary;
                    else if (latticeFill == "lerp") {
                        if(c.altMode == "secondary") fillCol = lerpColor(primary, secondary, colorT);
                        else if(c.altMode = "unified") fillCol = lerpColor(primary, c.altCol, colorT);
                        else fillCol = lerpColor(primary, secondary, colorT);
                    }

                    if(c.altMode == "none") {
                        if(altTruth) renderPolygon(canv, currCorners, fillCol);
                    } else {
                        renderPolygon(canv, currCorners, fillCol);
                    }

                    if (c.renderEdges) renderPolygonEdges(canv, currCorners, edgeCol);

                    cornerPairs.push([currCornerA, currCornerB]);
                }

                let finalCorners = [
                    cornerPairs[cornerPairs.length-1][0],
                    cornerPairs[cornerPairs.length-1][1],
                    this.corners[2],
                    this.corners[1]
                ]
                let altTruth = flip ? subCount%2 == 0 : subCount%2 != 0;
                if (c.altMode == "none" && altTruth) renderPolygon(canv, finalCorners, altTruth ? primary : secondary);
                else {
                    if(c.altMode == "secondary") renderPolygon(canv, finalCorners, altTruth ? secondary : primary);
                    else if (c.altMode == "unified") renderPolygon(canv, finalCorners, altTruth ? c.altCol : primary);
                } 
                if (c.renderEdges) renderPolygonEdges(canv, finalCorners, edgeCol);
            }
        } else { // Horizontal Subdivision - dividing the box into two horizontal halves because it is taller than it is wide
            if(renderType == "lattice") {

                let centerLine = [
                    lerpPosVec(this.corners[0], this.corners[1], 0.50),
                    lerpPosVec(this.corners[3], this.corners[2], 0.50)
                ];
                let centerT = dist(centerLine[0][0], centerLine[0][1], centerLine[1][0], centerLine[1][1])/hyp;

                let subCount = map(centerT, 0, 1, 1, round(random(8, 11)), true);

                let cornerPairs = [
                    [this.corners[0], this.corners[1]],
                ]

                for(let i = 1; i < subCount; i++) {
                    let t = i / subCount;

                    let currCornerA = new CornerPoint(...lerpPosVec(this.corners[0], this.corners[3], t));
                    let currCornerB = new CornerPoint(...lerpPosVec(this.corners[1], this.corners[2], t));

                    let currCorners = [
                        cornerPairs[i-1][0],
                        cornerPairs[i-1][1],
                        currCornerB,
                        currCornerA
                    ];

                    let altTruth = flip ? i%2 == 0 : i%2 != 0;
                    let fillCol, colorT = map(i, 1, subCount-1, 0.0, 1.0);;
                    if(latticeFill == "flip") fillCol = altTruth ? primary : secondary;
                    else if (latticeFill == "lerp") {
                        if(c.altMode == "secondary") fillCol = lerpColor(primary, secondary, colorT);
                        else if(c.altMode = "unified") fillCol = lerpColor(primary, c.altCol, colorT);
                        else fillCol = lerpColor(primary, secondary, colorT);
                    }

                    if(c.altMode == "none") {
                        if(altTruth) renderPolygon(canv, currCorners, fillCol);
                    } else {
                        renderPolygon(canv, currCorners, fillCol);
                    }

                    if (c.renderEdges) renderPolygonEdges(canv, currCorners, edgeCol);

                    cornerPairs.push([currCornerA, currCornerB]);
                }

                let finalCorners = [
                    cornerPairs[cornerPairs.length-1][0],
                    cornerPairs[cornerPairs.length-1][1],
                    this.corners[2],
                    this.corners[3]
                ]
                let altTruth = flip ? subCount%2 == 0 : subCount%2 != 0;
                if (c.altMode == "none" && altTruth) renderPolygon(canv, finalCorners, altTruth ? primary : secondary);
                else {
                    if(c.altMode == "secondary") renderPolygon(canv, finalCorners, altTruth ? secondary : primary);
                    else if (c.altMode == "unified") renderPolygon(canv, finalCorners, altTruth ? c.altCol : primary);
                }
                if (c.renderEdges) renderPolygonEdges(canv, finalCorners, edgeCol);
            }
        } 



        // renderRect(this.corners, this.c);
    }

    renderBase() {
        let dark_c = lerpColor(this.col, color(0), 0.0);
        renderPolygon(this.corners, dark_c);

    }
}

function pullCorners(corners) {
    // "Pull in" on one axis
    let amt = random(0.02, 0.30);
    let bias = random(["left", "right", "both"]);
    if(random() > 0.0) {
        let edgeA = [corners[0], corners[1]];
        let edgeB = [corners[3], corners[2]];

        if(bias == "left") {
            let newAPos = [
                lerp(edgeA[0].x, edgeA[1].x, amt),
                lerp(edgeA[0].y, edgeA[1].y, amt)
            ];
            let newACorner = new CornerPoint(...newAPos);

            let newBPos = [
                lerp(edgeB[0].x, edgeB[1].x, amt),
                lerp(edgeB[0].y, edgeB[1].y, amt)
            ];
            let newBCorner = new CornerPoint(...newBPos);

            return [
                newACorner,
                corners[1],
                corners[2],
                newBCorner,
            ];
        } else if (bias == "right") {
            let newAPos = [
                lerp(edgeA[0].x, edgeA[1].x, 1 - amt),
                lerp(edgeA[0].y, edgeA[1].y, 1 - amt)
            ];
            let newACorner = new CornerPoint(...newAPos);

            let newBPos = [
                lerp(edgeB[0].x, edgeB[1].x, 1 - amt),
                lerp(edgeB[0].y, edgeB[1].y, 1 - amt)
            ];
            let newBCorner = new CornerPoint(...newBPos);

            return [
                corners[0],
                newACorner,
                newBCorner,
                corners[3],
            ];
        } else if (bias == "both") {
            amt = amt/2;

            let newAPos = [
                lerp(edgeA[0].x, edgeA[1].x, amt),
                lerp(edgeA[0].y, edgeA[1].y, amt)
            ];
            let newACorner = new CornerPoint(...newAPos);

            let newBPos = [
                lerp(edgeB[0].x, edgeB[1].x, amt),
                lerp(edgeB[0].y, edgeB[1].y, amt)
            ];
            let newBCorner = new CornerPoint(...newBPos);

            let newAPos2 = [
                lerp(edgeA[0].x, edgeA[1].x, 1 - amt),
                lerp(edgeA[0].y, edgeA[1].y, 1 - amt)
            ];
            let newACorner2 = new CornerPoint(...newAPos2);

            let newBPos2 = [
                lerp(edgeB[0].x, edgeB[1].x, 1 - amt),
                lerp(edgeB[0].y, edgeB[1].y, 1 - amt)
            ];
            let newBCorner2 = new CornerPoint(...newBPos2);

            return [
                newACorner,
                newACorner2,
                newBCorner2,
                newBCorner,
            ];
        }
    } else {
        let edgeA = [corners[0], corners[3]];
        let edgeB = [corners[1], corners[2]];

        if(bias == "left") {
            let newAPos = [
                lerp(edgeA[0].x, edgeA[1].x, amt),
                lerp(edgeA[0].y, edgeA[1].y, amt)
            ];
            let newACorner = new CornerPoint(...newAPos);

            let newBPos = [
                lerp(edgeB[0].x, edgeB[1].x, amt),
                lerp(edgeB[0].y, edgeB[1].y, amt)
            ];
            let newBCorner = new CornerPoint(...newBPos);

            return [
                newACorner,
                corners[1],
                corners[2],
                newBCorner,
            ];
        } else if (bias == "right") {
            let newAPos = [
                lerp(edgeA[0].x, edgeA[1].x, 1 - amt),
                lerp(edgeA[0].y, edgeA[1].y, 1 - amt)
            ];
            let newACorner = new CornerPoint(...newAPos);

            let newBPos = [
                lerp(edgeB[0].x, edgeB[1].x, 1 - amt),
                lerp(edgeB[0].y, edgeB[1].y, 1 - amt)
            ];
            let newBCorner = new CornerPoint(...newBPos);

            return [
                corners[0],
                newACorner,
                newBCorner,
                corners[3],
            ];
        } else if (bias == "both") {
            amt = amt/2;

            let newAPos = [
                lerp(edgeA[0].x, edgeA[1].x, amt),
                lerp(edgeA[0].y, edgeA[1].y, amt)
            ];
            let newACorner = new CornerPoint(...newAPos);

            let newBPos = [
                lerp(edgeB[0].x, edgeB[1].x, amt),
                lerp(edgeB[0].y, edgeB[1].y, amt)
            ];
            let newBCorner = new CornerPoint(...newBPos);

            let newAPos2 = [
                lerp(edgeA[0].x, edgeA[1].x, 1 - amt),
                lerp(edgeA[0].y, edgeA[1].y, 1 - amt)
            ];
            let newACorner2 = new CornerPoint(...newAPos2);

            let newBPos2 = [
                lerp(edgeB[0].x, edgeB[1].x, 1 - amt),
                lerp(edgeB[0].y, edgeB[1].y, 1 - amt)
            ];
            let newBCorner2 = new CornerPoint(...newBPos2);

            return [
                newACorner,
                newACorner2,
                newBCorner2,
                newBCorner,
            ];
        }
    }
    
}

function renderPolygon(canv, pts, col, wobble=true) {
    if(wobble) col = wobbleColRange(col, 0.10);

    canv.stroke(col);
    canv.strokeWeight(0.25);
    canv.fill(col);
    
    canv.beginShape();
    for (let i = 0; i < pts.length; i++) {
        canv.vertex(pts[i].x, pts[i].y);
    }
    canv.endShape(CLOSE);
}

function renderPolygonEdges(canv, pts, c) {
    for(let i = 0; i < pts.length; i++) {
        let next = (i + 1) % pts.length;
        sketchyLineNew(canv, [pts[i].x, pts[i].y], [pts[next].x, pts[next].y], c, 0.5);
    }
}


function renderRect(corners, c) {

    if(random() > 0.5) {
        // "Rotate" the corners
        let temp = corners[0];
        corners[0] = corners[1];
        corners[1] = corners[2];
        corners[2] = corners[3];
        corners[3] = temp;
    }

    let edges = [
        [corners[0], corners[1]],
        [corners[1], corners[2]],
        [corners[2], corners[3]],
        [corners[3], corners[0]]
    ]

    // let count = random(50, 100);
    let count = 15;

    for(let i = 0; i < count; i++) {
        line_pts = [];

        let edge1 = random(edges);
        let edge2 = random(edges);
        while(edge2 == edge1) edge2 = random(edges);

        let p1 = lerpPosVec(edge1[0], edge1[1], random());
        let p2 = lerpPosVec(edge2[0], edge2[1], random());

        line_pts.push(lerpPosVec(p1, p2, random()));

        edge1 = random(edges);
        edge2 = random(edges);  
        while(edge2 == edge1) edge2 = random(edges);
        p1 = lerpPosVec(edge1[0], edge1[1], random());
        p2 = lerpPosVec(edge2[0], edge2[1], random());

        line_pts.push(lerpPosVec(p1, p2, random()));

        sketchyLine(...line_pts, c);
    }
}

function sketchyLine(a, b, col) {
    let distance = dist(a[0], a[1], b[0], b[1]);
    let normDistance = distance/w;

    let density = 0.0005;
    let ct = normDistance/density;

    let nDetail = random(5, 15);
    let nStrength = random(0.0025, 0.005) * w;

    let rRange = [
        w*0.001,
        w*0.0025
    ];  

    let cTrans = color(red(col), green(col), blue(col), 0);
    noStroke();
    for(let i = 0; i < ct; i++) {
        let t = i/ct;
        let p = lerpPosVec(a, b, t);

        let pNorm = [
            p[0]/width,
            p[1]/height
        ];

        let n = noise(pNorm[0] * nDetail, pNorm[1] * nDetail)*0.90 + random()*0.10;
        let na = lerp(-1, 1, n) * TAU;
        let offX = nStrength * cos(na);
        let offY = nStrength * sin(na); 

        let r = random(...rRange);
        let curr_c = lerpColor(col, cTrans, random());

        fill(curr_c);

        circle(p[0] + offX, p[1] + offY, r);

    }
}

function sketchyLineNew(canv, a, b, col, str, smod=1) {
    let distance = dist(a[0], a[1], b[0], b[1]);
    let normDistance = distance/w;
    let density = w/700000;
    let ct = normDistance/density;

    let colTrans = color(red(col), green(col), blue(col), 0);
    let colOptions = [];
    for(let i = 5; i < 10; i++) {
        colOptions.push(lerpColor(col, colTrans, i/10));
    }

    let rRange = [w/600, w/400];

    let broken = false;

    canv.fill(col);
    canv.noStroke();

    for(let i = 0; i < ct; i++) {

        if(!broken && random() > 0.98) broken = !broken;
        else if(broken && random() > 0.97) broken = !broken;
        if (broken) continue;

        let t = i/ct;
        let p = [
            lerp(a[0], b[0], t),
            lerp(a[1], b[1], t)
        ];

        if(p[0] < 0 || p[0] > width || p[1] < 0 || p[1] > height) continue;

        let n = 2*noise(p[0] * 0.075, p[1] * 0.075) - 1;
        let na = lerp(0, TAU, n);
        let offX = cos(na) * str;
        let offY = sin(na) * str;

        canv.fill(random(colOptions));

        let currR = random(...rRange)/2 * smod;

        canv.beginShape();
        for(let j = 0; j < 5; j++) {
            let tj = j/5;
            let aj = tj * TAU;  

            let pj = [
                p[0] + (cos(aj) * random(0.5, 1.1) * currR),
                p[1] + (sin(aj) * random(0.5, 1.1) * currR)
            ];

            canv.curveVertex(...pj);
        }
        canv.endShape(CLOSE);

        // canv.circle(p[0] + offX, p[1] + offY, random(width/600, width/400));
    }

}

function sketchyCircleEdge(center, radius, col, str) {
    let circ = TAU * radius;

    let density = 0.80;
    let ct = circ/density;
    let broken = false;

    let colTrans = color(red(col), green(col), blue(col), 0);
    let colOptions = [];
    for(let i = 5; i < 10; i++) {
        colOptions.push(lerpColor(col, colTrans, i/10));
    }

    print(colOptions);

    noStroke();
    fill(col);

    print("circle", ct);

    for(let i = 0; i < ct; i++) {
        if(!broken && random() > 0.98) broken = !broken;
        else if(broken && random() > 0.97) broken = !broken;
        if (broken) continue;

        t = i/ct;
        let a = t * TAU;
        let x = center[0] + cos(a) * radius;
        let y = center[1] + sin(a) * radius;

        let n = 2*noise(x * 0.075, y * 0.075) - 1;
        let na = lerp(0, TAU, n);
        let offX = cos(na) * str;
        let offY = sin(na) * str;

        fill(random(colOptions));
        circle(x + offX, y + offY, random(0.5, 1.5));
    }
}

class CornerPoint {
    constructor(x, y) {
        this.x = x;
        this.y = y;

        this.beenOffset = false;
    }

    offset(str = 0.02) {
        if(this.beenOffset) return;
        let n = 2 * noise(this.x * 0.03, this.y * 0.03) - 1;
        let a = TAU * n;
        let d = str * width;

        this.x += cos(a) * d;
        this.y += sin(a) * d;
        this.beenOffset = true;
    }
}

function radialGradient(sX, sY, sR, eX, eY, eR, colorS, colorE){
    let gradient = drawingContext.createRadialGradient(
      sX, sY, sR, eX, eY, eR
    );
    gradient.addColorStop(0, colorS);
    gradient.addColorStop(1, colorE);
  
    drawingContext.fillStyle = gradient;
}

function linearGradient(sX, sY, eX, eY, colorS, colorE){
    let gradient = drawingContext.createLinearGradient(
      sX, sY, eX, eY
    );
    gradient.addColorStop(0, colorS);
    gradient.addColorStop(1, colorE);
    drawingContext.fillStyle = gradient;
    // drawingContext.strokeStyle = gradient;
}

function adjNoise(x = 0, y = 0, z = 0) {
    let n = noise(x, y, z);
    n += 0.033;
    n = map(n, 0.3, 0.7, 0, 1, true);
    return n;
}