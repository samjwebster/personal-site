// sketch.js
// GLOBALS

let p;
let treeRenderer;
let fxseed;
let granulated = false;
let doneRendering = false;

// function getSeed() {
//     // fxseed = floor($fx.rand() * 9999999999);
//     fxseed = floor(random() * 9999999999);
// }

// function resetSeed() {
//     randomSeed(fxseed);
//     noiseSeed(fxseed);
// }

function setup() {
    let cnv = createCanvas(window.innerWidth, window.innerHeight);
    cnv.parent("canvas_container");

    let reset_button = document.getElementById("reset-button");
    reset_button.onclick = regenerate;
    
    regenerate();
}

function regenerate() {
    p = getPalette({ banks: [christmasBank, basicBank, porcelainBank], shuffle: false });
    let t = new Tree();
    treeRenderer = t.renderGenerator();

    doneRendering = false;

    clear();
    loop();
}

function draw() {
    let nxt = treeRenderer.next();
    if(nxt.done && !doneRendering) {
        doneRendering = true;
        console.log("Rendering complete!");
        noLoop();
        if(!granulated) {
            granulate(6);
            granulated = true;
        }
    }
}

class Tree {
    constructor() {
        this.treeHeight = random(0.80, 0.93) * height;

        this.startingPos = [
            width * random(0.48, 0.52),
            height/2 + this.treeHeight/2,
        ];

        p.shuffle();

        this.trunkCol = darkenCol(p.get(0), random(0.25, 0.5));
        this.leavesCol = p.get(1);
        this.leavesShadowCol = p.get(2);

        if(brightness(this.leavesCol) < brightness(this.leavesShadowCol)) {
            let temp = this.leavesCol;
            this.leavesCol = this.leavesShadowCol;
            this.leavesShadowCol = temp;
        }

        this.leavesShadowCol = lerpColor(this.leavesShadowCol, this.trunkCol, random(0.33, 0.66));

        this.groundCol = p.get(3);

        if(brightness(this.groundCol) > brightness(this.leavesCol)) {
            let temp = this.groundCol;
            this.groundCol = this.leavesCol;
            this.leavesCol = temp;
        }

        this.snowCol = lerpColor(p.r(), color(255), random(0.70, 0.85));

        this.species = random(["fir", "spruce", "pine"]);
        this.snowing = random([true, false]);
        this.decorated = random([true, false]);
        this.spiral = random() < 0.01;

        // $fx.features({
        //     "Species": this.species,
        //     "Snowing": this.snowing,
        //     "Decorated": this.decorated,
        //     "Spiral": this.spiral,
        // })

        this.generate();
    }

    generate() {

        this.lines = [];
        let trunkDepth = 0;

        // Ground
        let groundCount = random(100, 200);
        let depthRange = [-10, 10];

        for(let i = 0; i < groundCount; i++) {
            let t = i/groundCount;
            let depth = trunkDepth * lerp(...depthRange, t);

            let y = lerp(height, this.startingPos[1] - 0.025*height, 1-t);

            let x1 = width*random();
            let x2 = width*random();

            let feather = random(0.001, 0.003) * width;
            let col = wobbleCol(this.snowing ? this.snowCol : this.groundCol, 0.025);

            this.lines.push({
                a: [x1, y*random(0.99, 1.01)],
                b: [x2, y*random(0.99, 1.01)],
                col: col,
                feather: feather,
                depth: depth,
            });
        }

        // Snow
        if(this.snowing) {
            let snowFlakeCount = random(1000, 2000);

            let snowDir = random()*TAU;
            let snowSpeed = random(0.001, 0.0025) * width;
            let snowDepthRange = [-height, height];

            for(let i = 0; i < snowFlakeCount; i++) {
                let t = (i/snowFlakeCount)**3;
                let currDepth = trunkDepth + lerp(...snowDepthRange, t);

                let currGroundY = 0.99*lerp(height, this.startingPos[1] - 0.025*height, 1-t);
                
                let currSnowSpeed = snowSpeed * (width*lerp(0.0033, 0.0075, t));
                let startingPos = [width*random(), random(0, currGroundY)];
                let endingPos = [startingPos[0] + cos(snowDir)*currSnowSpeed, startingPos[1] + sin(snowDir)*currSnowSpeed];
                
                let feather = lerp(0.33, 1, 1-t)*(0.004*width);
                let col = wobbleCol(this.snowCol, 0.025);
                // let col = this.snowCol;

                this.lines.push({
                    a: startingPos,
                    b: endingPos,
                    col: col,
                    feather: feather,
                    depth: currDepth,
                });
            }
        }

        // Trunk
        let trunkWidth = random(0.025, 0.05) * width;

        let trunkStart = this.startingPos;
        let trunkEnd = [this.startingPos[0], this.startingPos[1] - this.treeHeight];

        let lineCount = random(25, 50);
        for(let i = 0; i < lineCount; i++) {
            let startArea = [trunkStart[0] + random(-0.5, 0.5)*trunkWidth, trunkStart[1]];

            let lowPos = lerpPos(startArea, trunkEnd, random(0.10));
            let highPos = lerpPos(startArea, trunkEnd, random(0.66, 1.0));

            let feather = random(0.0001, 0.0025) * width;
            let col = wobbleCol(this.trunkCol, 0.025);

            this.lines.push({
                a: lowPos,
                b: highPos,
                col: col,
                feather: feather,
                depth: trunkDepth,
                type: "trunk",
            });
        } 

        // Branches
        let branchCount = random(300, 600);

        let branchAngles = [];
        let nSpirals = random([3, 4, 5, 6, 7, 8]);
        for(let i = 0; i < branchCount; i++) {
            let t = i/branchCount;
            branchAngles.push(nSpirals*t*TAU);
        }

        if (!this.spiral) branchAngles = shuffleArray(branchAngles);

        let allowedArea = [random(0.06, 0.15), 1.0];

        let maxBranchLength = random(0.25, 0.40) * this.treeHeight;

        let minTilt, maxTilt;
        let branchMod = (t) => t;
        if(this.species == "fir") {
            minTilt = -PI/12;
            maxTilt = PI/2;
            branchMod = (t) => t ** 1.10
        } else if (this.species == "spruce") {
            minTilt = 0;
            maxTilt = PI/3;
            branchMod = (t) => 1 - ((1 - t)**1.25);
        } else if (this.species == "pine") {    
            minTilt = -PI/12;
            maxTilt = PI/2;
            branchMod = (t) => t ** 1.33;
        }

        for(let i = 0; i < branchCount; i++) {
            let t = i/branchCount;
            let tNext = (i+1)/branchCount;
            let startArea = [trunkStart[0] + random(-0.5, 0.5)*trunkWidth*(1-t), trunkStart[1]];
            
            let branchStartR = random(0.2, 0.8)
            let branchStart = lerpPos(startArea, trunkEnd, lerp(...allowedArea, lerp(t, tNext, branchStartR)));

            // let branchAngle = random()*TAU;
            let branchAngle = branchAngles[i];
            // let branchLen = random(0.75, 1.0)*maxBranchLength*(1-t);
            let branchLen = random(0.75, 1.0)*maxBranchLength*(branchMod(1-t));

            // let branchTilt = random(-1, -0.1)*maxTilt*lerp(0.01, 1.0, t);
            let branchTilt = -1*lerp(minTilt, maxTilt, t);

            let branchEnd = [
                branchStart[0] + cos(branchAngle)*branchLen,
                branchStart[1] + branchLen*sin(branchTilt)
            ];

            let angOfBranch = atan2(branchEnd[1] - branchStart[1], branchEnd[0] - branchStart[0]);

            let anchor1 = lerpPos(branchStart, branchEnd, random(0.20, 0.40));
            let anchor2 = lerpPos(branchStart, branchEnd, random(0.60, 0.80));

            
            if(this.species == "fir") { // Bend up
                let triCorner = [branchEnd[0], branchStart[1]];

                let maxAnchorLerp;
                if(this.species == "fir") {
                    maxAnchorLerp = 0.25;
                } else {
                    maxAnchorLerp = 0.33;
                }

                anchor1 = lerpPos(anchor1, triCorner, random()*maxAnchorLerp);
                anchor2 = lerpPos(anchor2, triCorner, random()*maxAnchorLerp);
            } else { // Sag down
                let sagAmount = lerp(0.05, 0.15, 1-t) * branchLen * random(0.90, 1.10);

                anchor1 = [anchor1[0], anchor1[1] + random(0.75, 1)*sagAmount];
                anchor2 = [anchor2[0], anchor2[1] + random(0.75, 1)*sagAmount];
            }


            let depth = trunkDepth - sin(branchAngle)*branchLen;
            let feather = random(0.0005, 0.0015) * width;
            let col = wobbleCol(this.trunkCol, 0.025);

            for(let b = 0; b < 2; b++) {
                this.lines.push({
                    a: branchStart,
                    b: branchEnd,
                    anchor1: anchor1,
                    anchor2: anchor2,
                    col: col,
                    feather: feather * (b == 0 ? 1 : 2),
                    depth: depth,
                    type: "branch",
                });

            }

            // continue;

            // Needles
            let needleCount = 75 * branchLen/maxBranchLength;
            let maxNeedleLength = lerp(0.01, 0.04, 1-t) * this.treeHeight;
            for(let j = 0; j < needleCount; j++) {
                let startR = random(0.025, 1.0);
                let needleStart = lerpBezier(branchStart, anchor1, anchor2, branchEnd, startR);

                let subAngPos1 = lerpBezier(branchStart, anchor1, anchor2, branchEnd, max(startR - 0.01, 0));
                let subAngPos2 = lerpBezier(branchStart, anchor1, anchor2, branchEnd, min(startR + 0.01, 1));
                let angOfSubBranch = atan2(subAngPos2[1] - subAngPos1[1], subAngPos2[0] - subAngPos1[0]);

                let needleAngle = angOfSubBranch + random(-0.5, 0.5)*PI/2;

                let needleLen = random(0.75, 1.0)*maxNeedleLength;

                let needleEnd = [
                    needleStart[0] + cos(needleAngle)*needleLen,
                    needleStart[1] + sin(needleAngle)*needleLen
                ];

                feather = random(0.0001, 0.002) * width;
                
                let colorPct = map(startR*branchLen, 0, branchLen, 0, 1);
                col = wobbleCol(
                    lerpColor(this.leavesShadowCol, this.leavesCol, 
                        random() < 0.75 ? colorPct : 1 - colorPct
                    ), 0.025);

                this.lines.push({
                    a: needleStart,
                    b: needleEnd,
                    col: col,
                    feather: feather,
                    depth: depth + random(-0.1, 0.5),
                    type: "needle",
                });


            }
        }   

        // Decorations

        if(this.decorated) {
            let decPalette = getPalette({ banks: [christmasBank, basicBank, porcelainBank], shuffle: false });
            if(random() > 0.0) decPalette = p;
            decPalette.shuffle();
            

            let branches = this.lines.filter(l => l.type == "branch");

            branches = branches.filter(b => random() < 0.66);
            branches = branches.filter(b => b.a[1] > height/4 || random() > 0.66);


            // Lights
            let lightDensity = 0.06 * width;

            let lightAngle = random()*PI;
            let lightLength = random(0.0075, 0.015) * this.treeHeight;

            let lightType = random(["flare", "halo"]);

            for (let branch of branches) {
                let maxNLights = floor(dist(...branch.a, ...branch.b)/lightDensity);
                let nLights = random(0, maxNLights);
                // lightType="halo";

                for(let i = 0; i < nLights; i++) {
                    let t = i/nLights;
                    let tNext = (i+1)/nLights;
                    let lightPos = lerpBezier(branch.a, branch.anchor1, branch.anchor2, branch.b, constrain(random(t, tNext), 0, 1));
                    let feather = random(0.0015, 0.003) * width/2;
                    let col = lerpColor(color(255), decPalette.r(), random(0.05, 0.15));
                    let depth = branch.depth + 0.50;

                    if(lightType == "flare") {
                        let vertLineStart = [
                            lightPos[0] + cos(lightAngle)*random(0.5, 2)*lightLength,
                            lightPos[1] + sin(lightAngle)*random(0.5, 2)*lightLength,
                        ]

                        let vertLineEnd = [
                            lightPos[0] - cos(lightAngle)*random(0.5, 2)*lightLength,
                            lightPos[1] - sin(lightAngle)*random(0.5, 2)*lightLength,
                        ]

                        this.lines.push({
                            a: vertLineStart,
                            b: vertLineEnd,
                            col: col,
                            feather: feather,
                            depth: depth,
                            type: "light",
                        });

                        let horzLineStart = [
                            lightPos[0] + sin(lightAngle)*lightLength,
                            lightPos[1] - cos(lightAngle)*lightLength,
                        ]

                        let horzLineEnd = [
                            lightPos[0] - sin(lightAngle)*lightLength,
                            lightPos[1] + cos(lightAngle)*lightLength,
                        ]

                        this.lines.push({
                            a: horzLineStart,
                            b: horzLineEnd,
                            col: col,
                            feather: feather,
                            depth: depth,
                            type: "light",
                        });
                    } else if (lightType == "halo") {
                        // first small tiny white circle
                        let tinyR = 0.0025*width;
                        let tinyFeather = random(0.0001, 0.001) * width;
                        let aStart = random()*PI;
                        for(let j = 0; j < 5; j++) {
                            let t = j/5;
                            let aTop = aStart + t*PI;
                            let aBot = aStart - t*PI;

                            let posTop = [
                                lightPos[0] + cos(aTop)*tinyR,
                                lightPos[1] + sin(aTop)*tinyR,
                            ];

                            let posBot = [
                                lightPos[0] + cos(aBot)*tinyR,
                                lightPos[1] + sin(aBot)*tinyR,
                            ];

                            this.lines.push({
                                a: posTop,
                                b: posBot,
                                col: color(255),
                                feather: tinyFeather,
                                depth: depth,
                                type: "light",
                            });
                        }

                        // then larger tinted circle
                        let largeR = random(0.005, 0.01)*width;
                        let largeCount = random(5, 10);

                        for(let j = 0; j < largeCount; j++) {
                            if (random() < 0.40) continue;

                            let t = j/largeCount;
                            let tNext = (j+1)/largeCount;
                            let aCurr = t * TAU;
                            let aNext = tNext * TAU;

                            let posA = [
                                lightPos[0] + cos(aCurr)*largeR,
                                lightPos[1] + sin(aCurr)*largeR,
                            ];

                            let posB = [
                                lightPos[0] + cos(aNext)*largeR,
                                lightPos[1] + sin(aNext)*largeR,
                            ];

                            this.lines.push({
                                a: posA,
                                b: posB,
                                col: col,
                                feather: tinyFeather,
                                depth: depth,
                                type: "light",
                            });
                        }
                    }


                }

            }

            // Baubles
            let baubleCount = random(75, 150);
            let maxBaubleRadius = random(0.0075, 0.0125) * this.treeHeight;

            let branchChances = [];
            for(let i = 0; i < branches.length; i++) {
                let branchChance = floor(dist(...branches[i].a, ...branches[i].b));

                for(let j = 0; j < branchChance; j++) {
                    branchChances.push(i);
                }
            }

            for(let i = 0; i < baubleCount; i++) {
                let currBranchIdx = random(branchChances);
                let currBranch = branches[currBranchIdx];

                if(currBranch.depth < 0) currBranch = random(branches);

                let branchPos = lerpBezier(currBranch.a, currBranch.anchor1, currBranch.anchor2, currBranch.b, random(0.33, 0.99));

                let baublePos = [
                    branchPos[0],
                    branchPos[1] + random(0.005, 0.0125)*this.treeHeight,
                ];

                let baubleRadius = random(0.25, 1)*maxBaubleRadius;
                let feather = random(0.0005, 0.001) * width;
                
                // let colA = decPalette.r();
                // let colB = decPalette.r();
                // while(colB == colA) colB = decPalette.r();

                // hanging line to bauble
                this.lines.push({
                    a: branchPos,
                    b: baublePos,
                    col: lerpColor(decPalette.r(), this.trunkCol, 0.5),
                    feather: feather,
                    depth: currBranch.depth,
                    type: "decoration",
                });

                let lineCount = lerp(25, 50, baubleRadius/maxBaubleRadius);
                let aStart = random()*PI;
                for(let j = 0; j < lineCount; j++) {
                    let t = j/lineCount;
                    let aTop = aStart + t * PI;
                    let aBot = aStart - t * PI;

                    // console.log(aTop, aBot);

                    let posTop = [
                        baublePos[0] + cos(aTop)*baubleRadius,
                        baublePos[1] + sin(aTop)*baubleRadius,
                    ];

                    let posBot = [
                        baublePos[0] + cos(aBot)*baubleRadius,
                        baublePos[1] + sin(aBot)*baubleRadius,
                    ];

                    // console.log(posTop, posBot)

                    this.lines.push({
                        a: posTop,
                        b: posBot,
                        col: lerpColor(decPalette.r(), color(0), 0.10),
                        feather: feather,
                        depth: currBranch.depth + 1,
                        type: "decoration",
                    });
                }
                

            }

            // Tinsel

            // Sort branches by height descending
            branches.sort((a, b) => b.a[1] - a.a[1]);

            for(let i = 0; i < branches.length-1; i++) {
                let currBranch = branches[i];

                if(random() > 0.5 && i < branches.length - 5) i += round(random(1,5));

                if (i >= branches.length - 1) break;

                let nextBranch = branches[i+1];

                //line between branches
                let branchAPos = lerpBezier(currBranch.a, currBranch.anchor1, currBranch.anchor2, currBranch.b, random(0.50, 0.90));

                let branchBPos = lerpBezier(nextBranch.a, nextBranch.anchor1, nextBranch.anchor2, nextBranch.b, random(0.50, 0.90));

                // Sag anchors


                let anchor1 = lerpPos(branchAPos, branchBPos, random(0.25, 0.33));
                let anchor2 = lerpPos(branchAPos, branchBPos, random(0.66, 0.75));

                anchor1[1] += random(0.01, 0.05)*this.treeHeight;

                anchor2[1] += random(0.01, 0.05)*this.treeHeight;


                let feather = random(0.001, 0.0025) * width;
                let col = decPalette.r();

                this.lines.push({
                    a: branchAPos,
                    b: branchBPos,
                    anchor1: anchor1,
                    anchor2: anchor2,
                    col: col,
                    feather: feather,
                    depth: min(currBranch.depth, nextBranch.depth) + 1,
                    type: "decoration",
                });

                this.lines.push({
                    a: branchAPos,
                    b: branchBPos,
                    anchor1: anchor1,
                    anchor2: anchor2,
                    col: col,
                    feather: feather/2,
                    depth: min(currBranch.depth, nextBranch.depth) + 1,
                    type: "decoration",
                });

            }

            // Star

            let points = 5;
            let starDepth = 5;

            let starPos = this.startingPos;
            starPos[1] -= this.treeHeight;

            let starRadius = random(0.015, 0.025) * this.treeHeight;
            let feather = random(0.0005, 0.001) * width;

            let starCol = decPalette.r();
            
            for(let i = 0; i < points; i++) {
                let a = -PI/2 + i/points * TAU;
                let x = starPos[0] + cos(a) * starRadius;
                let y = starPos[1] + sin(a) * starRadius;

                let oppPos = [
                    starPos[0] + cos(a + PI) * starRadius/4,
                    starPos[1] + sin(a + PI) * starRadius/4,
                ]

                for(let j = 0; j < 10; j++) {
                    let aInner = -PI/2 + j/5 * TAU;
                    let x2 = oppPos[0] + cos(aInner) * starRadius/4
                    let y2 = oppPos[1] + sin(aInner) * starRadius/4;

                    this.lines.push({
                        a: [x, y],
                        b: [x2, y2],
                        col: lerpColor(color(255), starCol, 0.10),
                        feather: feather,
                        depth: starDepth,
                        type: "decoration",
                    });
                }
            }

            // star halo

            let haloRs = [
                starRadius * random(1.25, 2.00),
                starRadius * random(2.50, 3.50),
            ];

            let haloFeather = random(0.0001, 0.001) * width;

            for(let r of haloRs) {
                let hCount = random(15, 30);


                for(let j = 0; j < hCount; j++) {
                    if (random() < 0.50) continue;

                    let t = j/hCount;
                    let tNext = (j+1)/hCount;
                    let aCurr = t * TAU;
                    let aNext = tNext * TAU;

                    let posA = [
                        starPos[0] + cos(aCurr)*r,
                        starPos[1] + sin(aCurr)*r,
                    ];

                    let posB = [
                        starPos[0] + cos(aNext)*r,
                        starPos[1] + sin(aNext)*r,
                    ];

                    this.lines.push({
                        a: posA,
                        b: posB,
                        col: lerpColor(starCol, color(255), random(0.50, 0.75)),
                        feather: haloFeather,
                        depth: starDepth-1,
                        type: "decoration",
                    });
                }
            }


        }
    }


    *renderGenerator() {
        // Sort lines by depth
        this.lines.sort((a, b) => a.depth - b.depth);

        noStroke();

        let skipper = 50;

        frameRate(30);
        let s = round((this.lines.length/skipper)/30) + 3;
        // saveGif("output", s);

        renderBackground();
        yield;

        blendMode(BLEND)

        let toRender = this.lines;
        // toRender = this.lines.filter(l=>l.type == "decoration");

        for(let i = 0; i < toRender.length; i++) {
            let line = toRender[i];

            if(line.anchor1) {
                scribblyBez(line.a, line.anchor1, line.anchor2, line.b, line.col, line.feather);
            } else {
                scribblyLine(line.a, line.b, line.col, line.feather);
            }
            if(i % skipper == 0) yield
        }

        yield;
    }
}

function renderBackground() {
    push();
    noStroke();
    let colA = p.r();
    let colB = p.r();
    // gradFill([0, 0], [width, height], colA, colB);

    let gradEdges = shuffleArray([0, 1, 2, 3]);

    let gradPoints = [];
    for(let i = 0; i < 4; i++) {
        let currEdge = gradEdges[i];
        if(currEdge == 0) {
            gradPoints.push([width*random(), 0]);
        } else if (currEdge == 1) {
            gradPoints.push([width*random(), height]);
        } else if (currEdge == 2) {
            gradPoints.push([0, height*random()]);
        } else if (currEdge == 3) {
            gradPoints.push([width, height*random()]);
        }
    }

    gradFill(
        gradPoints[0],
        gradPoints[1], 
        colA, 
        colB
    );
    rect(0,0,width,height);
    granulate(3);

    blendMode(random([BLEND, MULTIPLY, HARD_LIGHT, BURN]));

    colA = p.r();
    colA = color(colA.levels[0], colA.levels[1], colA.levels[2], 0.5*255);
    colB = p.r();
    colB = color(colB.levels[0], colB.levels[1], colB.levels[2], 0.5*255);
    gradFill(
        gradPoints[2], 
        gradPoints[3], 
        colA, 
        colB
    );
    rect(0,0,width,height);


    granulate(4);
    pop();
}


function scribblyBez(a, a1, a2, b, col, feather) {
    // let density = random(0.00025, 0.0075) * width;
    let density = 0.0005 * width;
    let d = 0;
    d += dist(...a, ...a1);
    d += dist(...a1, ...a2);
    d += dist(...a2, ...b);
    let count = floor(d/density);

    for(let i = 0; i < count; i++) {
        let t = i/count;
        let x = bezierPoint(a[0], a1[0], a2[0], b[0], t);
        let y = bezierPoint(a[1], a1[1], a2[1], b[1], t);

        let r = lerp(0.00075*width, 0.0015*width, random());
        let p = nPoint([x, y], r, 0.01); 
        p = rPos(p, feather);

        // if(p[0] < borderSize|| p[0] > width - borderSize || p[1] < borderSize || p[1] > height - borderSize) break;

        fill(transCol(wobbleCol(col, 0.075), random(0.25, 0.75)));
        circle(...p, r);    
    }
}

function scribblyLine(a, b, col, feather) {
    // let density = random(0.00025, 0.0075) * width;
    let density = 0.0005 * width;
    let count = floor(dist(...a, ...b)/density);

    for(let i = 0; i < count; i++) {
        let t = i/count;
        let x = lerp(a[0], b[0], t);
        let y = lerp(a[1], b[1], t);

        // let r = lerp(0.0005*width, 0.0015*width, random());
        let r = lerp(0.00075*width, 0.0015*width, random());
        let p = nPoint([x, y], r, 0.01); 
        p = rPos(p, feather);

        // if(p[0] < borderSize|| p[0] > width - borderSize || p[1] < borderSize || p[1] > height - borderSize) break;

        // if(random() > 0.99) blendMode(random([BLEND, HARD_LIGHT]));
        fill(transCol(wobbleCol(col, 0.05), random(0.25, 0.75)));
        circle(...p, r);    
    }
}

function rPos(p, r) {
    let a = random(0, 2*PI);
    return [
        p[0] + cos(a)*r,
        p[1] + sin(a)*r,
    ];
}

function darkenCol(col, pct) {
    push();
    colorMode(HSB);
    let new_b = brightness(col) * pct;
    let c = color(hue(col), saturation(col), new_b);
    pop();
    colorMode(RGB);
    return c;
}

// function keyPressed() {
//     if(key === "r") {
//         console.log("'r': Reset rendering");
//         resetRendering();
//     } else if (key === "1") {
//         console.log("'1': Rendering at pixel density 1");
//         pd = 1;
//         resetRendering();
//     } else if (key === "2") {
//         console.log("'2': Rendering at pixel density 2");
//         pd = 2;
//         resetRendering();
//     } else if (key === "3") {
//         console.log("'3': Rendering at pixel density 3");
//         pd = 3;
//         resetRendering();
//     } else if (key === "4") {
//         console.log("'4': Rendering at pixel density 4");
//         pd = 4;
//         resetRendering();
//     } else if (key === "5") {
//         console.log("'5': Rendering at pixel density 5");
//         pd = 5;
//         resetRendering();
//     } else if (key === "s") {
//         console.log("'s': Saving output as .png");
//         save(fxseed + ".png");
//     }
// }